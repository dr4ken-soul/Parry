import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const root = process.cwd();
const artifacts = `${root}/artifacts`;
mkdirSync(artifacts, { recursive: true });
const server = spawn(`${root}/node_modules/.bin/next`, ['start', '-p', '3100'], {
  cwd: root,
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (chunk) => { serverLog += chunk; });
server.stderr.on('data', (chunk) => { serverLog += chunk; });

const results = [];
const check = (name, condition, detail = '') => {
  results.push({ name, passed: Boolean(condition), detail });
  if (!condition) throw new Error(`${name}: ${detail}`);
};

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:3100/api/health');
      if (response.ok) { ready = true; break; }
    } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  check('Next production server starts', ready, serverLog);

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

  await page.goto('http://127.0.0.1:3100/', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Every command gets one last look.' }).waitFor();
  await page.getByText(/REPLAY · 2026-12-09/).waitFor();
  check('Landing hero shows labelled replay', await page.getByText(/REPLAY · 2026-12-09/).isVisible());
  check('Landing renders decision evidence', await page.locator('[data-seq="1045"]').count() === 1);
  check('3D canvas or its Blender fallback is visible', await page.locator('canvas, img[alt^="Blender-rendered"]').count() > 0);
  await page.screenshot({ path: `${artifacts}/landing-desktop.png`, fullPage: true });

  const firstBeat = page.locator('.beats-reveal').first();
  const beatImage = firstBeat.locator('.beat-image');
  check('Beat starts hidden before reveal', await firstBeat.getAttribute('data-visible') === 'false');
  await firstBeat.scrollIntoViewIfNeeded();
  await firstBeat.waitFor({ state: 'visible' });
  await page.waitForFunction((element) => element?.getAttribute('data-visible') === 'true', await firstBeat.elementHandle(), { timeout: 5000 });
  await page.waitForFunction((element) => getComputedStyle(element).clipPath.startsWith('inset(0'), await beatImage.elementHandle(), { timeout: 5000 });
  const revealedClip = await beatImage.evaluate((node) => getComputedStyle(node).clipPath);
  check('Beat image reveals on scroll down', revealedClip.startsWith('inset(0'), revealedClip);
  await page.locator('#main').evaluate((node) => node.scrollIntoView({ block: 'start' }));
  await page.waitForFunction((element) => element?.getAttribute('data-visible') === 'false', await firstBeat.elementHandle(), { timeout: 5000 });
  await page.waitForFunction((element) => getComputedStyle(element).clipPath.includes('10%') && !getComputedStyle(element).clipPath.startsWith('inset(0'), await beatImage.elementHandle(), { timeout: 5000 });
  const hiddenClip = await beatImage.evaluate((node) => getComputedStyle(node).clipPath);
  check('Beat image re-hides and replays on scroll up', hiddenClip.includes('10%'), hiddenClip);

  await page.getByRole('link', { name: 'Open the console' }).click();
  await page.locator('[data-seq="1045"]').waitFor();
  await page.locator('[data-seq="1045"]').click();
  await page.getByRole('heading', { name: 'Collision risk' }).waitFor();
  check('Decision deep-link is updated', page.url().includes('?d=1045'), page.url());
  check('Evidence drawer opens', await page.getByRole('heading', { name: 'Collision risk' }).isVisible());
  await page.getByRole('button', { name: 'Close evidence' }).first().click();
  await page.getByRole('heading', { name: 'Collision risk' }).waitFor({ state: 'detached' });
  check('Evidence closes', await page.getByRole('heading', { name: 'Collision risk' }).count() === 0);
  await page.getByRole('button', { name: /^veto\s+1$/ }).click();
  check('Verdict filter keeps only veto', await page.locator('[data-decision="veto"]').count() === 1 && await page.locator('[data-decision="pass"]').count() === 0);
  check('Replay scenario controls are disabled', await page.getByRole('button', { name: 'Run', exact: true }).first().isDisabled());
  check('Enabled controls use pointer cursor', await page.locator('button:not(:disabled), a').evaluateAll((nodes) => nodes.every((node) => getComputedStyle(node).cursor === 'pointer')));
  await page.screenshot({ path: `${artifacts}/console-desktop.png`, fullPage: true });

  await page.goto('http://127.0.0.1:3100/benchmarks', { waitUntil: 'networkidle' });
  check('Benchmarks direct link works', await page.getByRole('heading', { name: 'What the guard actually costs' }).isVisible());
  await page.screenshot({ path: `${artifacts}/benchmarks-desktop.png`, fullPage: true });
  await page.goto('http://127.0.0.1:3100/docs', { waitUntil: 'networkidle' });
  check('Docs direct link works', await page.getByRole('heading', { name: 'Build a guard you can inspect.' }).isVisible());
  await page.screenshot({ path: `${artifacts}/docs-desktop.png`, fullPage: true });

  const mobile = await browser.newPage({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1 });
  await mobile.goto('http://127.0.0.1:3100/console', { waitUntil: 'networkidle' });
  await mobile.locator('[data-seq="1045"]').waitFor();
  check('360px has no horizontal overflow', await mobile.evaluate(() => document.documentElement.scrollWidth <= 360), String(await mobile.evaluate(() => document.documentElement.scrollWidth)));
  if (await mobile.getByRole('dialog').count()) {
    check('Veto arrival auto-opens the mobile evidence sheet', await mobile.getByRole('dialog').isVisible());
    await mobile.getByRole('button', { name: 'Close evidence' }).click();
  }
  await mobile.locator('[data-seq="1045"]').click();
  check('Mobile evidence uses a dialog sheet', await mobile.getByRole('dialog').isVisible());
  await mobile.screenshot({ path: `${artifacts}/console-mobile-evidence.png`, fullPage: true });
  await mobile.getByRole('button', { name: 'Close evidence' }).click();
  await mobile.getByRole('dialog').waitFor({ state: 'detached' });

  check('No browser runtime errors', errors.length === 0, errors.join('\n'));
  await browser.close();
} catch (error) {
  results.push({ name: 'Browser smoke suite', passed: false, detail: error instanceof Error ? error.message : String(error) });
  console.error(error);
} finally {
  server.kill('SIGTERM');
}

writeFileSync(`${artifacts}/browser-smoke.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (results.some((result) => !result.passed)) process.exit(1);
