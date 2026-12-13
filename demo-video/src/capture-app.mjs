// Capture the real Parry application for the demo film.
//
// Drives the genuine production stack: native C simulator -> Node bridge -> Next.js
// production build -> Playwright. Nothing is mocked and the application is not modified.
//
// Each scenario becomes its own browser context so Playwright writes one video per
// segment (Playwright records at 25 fps; the assembly normalises the whole film to 30 fps).
//
// usage: node demo-video/src/capture-app.mjs
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const root = process.cwd();
const out = `${root}/demo-video/captures`;
const PORT_APP = 3200;
const PORT_BRIDGE = 8787;

await mkdir(out, { recursive: true });

const children = [];
function start(cmd, args, env = {}) {
  const child = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env }, stdio: 'ignore' });
  children.push(child);
  return child;
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return true;
    } catch {}
    await pause(500);
  }
  throw new Error(`timed out waiting for ${url}`);
}

let browser;
try {
  // --- real stack ---
  start('./qnx/build/host/parry_sim', ['--listen', '--bind', '127.0.0.1', '--steps', '100000', '--period-ms', '50']);
  await pause(600);
  start('node', ['bridge/server.mjs']);
  await pause(900);
  start(`${root}/node_modules/.bin/next`, ['start', '-p', String(PORT_APP)], {
    BRIDGE_URL: `http://127.0.0.1:${PORT_BRIDGE}`,
    NEXT_TELEMETRY_DISABLED: '1',
  });
  await waitForHttp(`http://127.0.0.1:${PORT_APP}/`);
  console.log('app up');

  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--force-device-scale-factor=1'] });

  const segments = [];

  async function segment(name, fn) {
    const dir = `${out}/raw-${name}`;
    await mkdir(dir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: { dir, size: { width: 1920, height: 1080 } },
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await fn(page);
    const video = page.video();
    await context.close();
    const path = await video.path();
    const dest = `${out}/${name}.webm`;
    await rename(path, dest);
    await writeFile(`${out}/${name}.errors.json`, JSON.stringify(errors, null, 2));
    segments.push({ name, file: dest, errors: errors.length });
    console.log(`segment ${name} -> ${dest} (${errors.length} page errors)`);
  }

  const runScenario = async (page, name) => {
    const button = page.getByText(name, { exact: true }).locator('..').locator('..')
      .getByRole('button', { name: 'Run', exact: true });
    // The scenario strip animates while the telemetry feed updates, so the button is
    // never "stable" for long. A forced click is how the project's own recorder
    // drives the same control.
    await button.click({ force: true });
  };

  // --- 1. live veto: collision scenario, evidence drawer ---
  await segment('console-veto', async (page) => {
    await page.goto(`http://127.0.0.1:${PORT_APP}/console`, { waitUntil: 'networkidle' });
    await page.getByText('connected target', { exact: true }).waitFor({ timeout: 30000 });
    await pause(2500);
    await page.mouse.move(430, 640, { steps: 12 });
    await pause(500);
    await runScenario(page, 'collision');
    await page.getByRole('heading', { name: 'Collision risk' }).waitFor({ timeout: 30000 });
    await pause(4000);
    await page.screenshot({ path: `${out}/still-veto.png` });
    await pause(12000);
  });

  // --- 2. limit then pass ---
  await segment('console-limit-pass', async (page) => {
    await page.goto(`http://127.0.0.1:${PORT_APP}/console`, { waitUntil: 'networkidle' });
    await page.getByText('connected target', { exact: true }).waitFor({ timeout: 30000 });
    await pause(2500);
    await runScenario(page, 'joint_limit');
    await pause(7000);
    await page.screenshot({ path: `${out}/still-limit.png` });
    await pause(4000);
    await runScenario(page, 'baseline_safe');
    await pause(7000);
    await page.screenshot({ path: `${out}/still-pass.png` });
    await pause(3000);
  });

  // --- 3. the 3D pipeline scene ---
  await segment('pipeline', async (page) => {
    await page.goto(`http://127.0.0.1:${PORT_APP}/`, { waitUntil: 'networkidle' });
    await page.getByText('Target telemetry', { exact: true }).waitFor({ timeout: 30000 });
    await pause(2000);
    const canvas = page.locator('canvas').first();
    await canvas.scrollIntoViewIfNeeded();
    await pause(4000);
    await page.screenshot({ path: `${out}/still-pipeline.png` });
    await pause(2000);
  });

  // --- 4. measured benchmarks page ---
  await segment('benchmarks', async (page) => {
    await page.goto(`http://127.0.0.1:${PORT_APP}/benchmarks`, { waitUntil: 'networkidle' });
    await pause(4000);
    await page.screenshot({ path: `${out}/still-benchmarks.png` });
    await pause(2000);
  });

  await writeFile(`${out}/segments.json`, JSON.stringify(segments, null, 2));
  console.log('CAPTURE OK', JSON.stringify(segments.map((s) => s.name)));
} catch (err) {
  console.error('CAPTURE FAILED:', err?.message || err);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  for (const c of children) c.kill('SIGKILL');
}
