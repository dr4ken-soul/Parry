import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const root = process.cwd();
const processes = [];
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env }, stdio: 'ignore' });
  processes.push(child);
  return child;
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const artifacts = `${root}/artifacts`;
await mkdir(`${artifacts}/demo-video`, { recursive: true });
let context;

try {
  start('./qnx/build/host/parry_sim', ['--listen', '--bind', '127.0.0.1', '--steps', '10000', '--period-ms', '50']);
  await pause(400);
  start('node', ['bridge/server.mjs']);
  start(`${root}/node_modules/.bin/next`, ['start', '-p', '3200'], { BRIDGE_URL: 'http://127.0.0.1:8787', NEXT_TELEMETRY_DISABLED: '1' });
  await pause(1500);

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: `${artifacts}/demo-video`, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

  await page.goto('http://127.0.0.1:3200/', { waitUntil: 'networkidle' });
  await page.getByText('Target telemetry', { exact: true }).waitFor();
  await pause(9000);
  await page.getByRole('heading', { name: 'Where Parry sits' }).scrollIntoViewIfNeeded();
  await pause(7000);
  await page.locator('canvas').scrollIntoViewIfNeeded();
  await pause(3000);
  await page.getByRole('heading', { name: 'Three questions, one gate' }).scrollIntoViewIfNeeded();
  await pause(5000);
  await page.getByRole('heading', { name: 'Run it yourself' }).scrollIntoViewIfNeeded();
  await pause(4000);

  await page.goto('http://127.0.0.1:3200/console', { waitUntil: 'networkidle' });
  await page.getByText('connected target', { exact: true }).waitFor();
  await pause(5000);
  const collisionRun = page.getByText('collision', { exact: true }).locator('..').locator('..').getByRole('button', { name: 'Run', exact: true });
  await collisionRun.click();
  await page.getByRole('heading', { name: 'Collision risk' }).waitFor({ timeout: 20000 });
  await pause(7000);
  const stopScenario = page.getByRole('button', { name: 'Stop scenario' });
  await stopScenario.waitFor({ state: 'visible' });
  // The scenario status strip animates beneath the button, so the click is dispatched
  // directly rather than waiting for the element to be "stable" during the animation.
  await stopScenario.click({ force: true });
  await stopScenario.waitFor({ state: 'detached', timeout: 15000 });
  await pause(1000);
  await page.getByRole('button', { name: 'Close evidence' }).first().click({ force: true });
  await page.getByRole('heading', { name: 'Collision risk' }).waitFor({ state: 'detached' });
  await pause(2500);
  const stress = page.getByRole('switch', { name: /CPU stress/ });
  // The switch re-renders when its state changes, so the wait re-queries the DOM
  // instead of holding a handle to the previous element.
  const stressChecked = (wanted) => page.waitForFunction((expected) => {
    const element = [...document.querySelectorAll('[role="switch"]')].find((candidate) => {
      const label = candidate.getAttribute('aria-label') ?? candidate.textContent ?? '';
      return label.toLowerCase().includes('cpu stress');
    });
    return element?.getAttribute('aria-checked') === expected;
  }, wanted, { timeout: 20000 });
  await stress.click({ force: true });
  await stressChecked('true');
  await pause(3000);
  await stress.click({ force: true });
  await stressChecked('false');
  await pause(4000);

  await page.goto('http://127.0.0.1:3200/benchmarks', { waitUntil: 'networkidle' });
  await pause(8000);
  await page.goto('http://127.0.0.1:3200/docs', { waitUntil: 'networkidle' });
  await pause(6000);
  await page.goto('http://127.0.0.1:3200/', { waitUntil: 'networkidle' });
  await page.locator('footer').scrollIntoViewIfNeeded();
  await pause(5000);

  if (errors.length) throw new Error(errors.join('\n'));
  const video = page.video();
  await context.close();
  context = undefined;
  if (!video) throw new Error('Playwright did not create a video');
  await video.saveAs(`${artifacts}/parry-demo.webm`);
  await browser.close();
  console.log(`${artifacts}/parry-demo.webm`);
} finally {
  if (context) await context.close();
  for (const child of processes.reverse()) child.kill('SIGTERM');
}
