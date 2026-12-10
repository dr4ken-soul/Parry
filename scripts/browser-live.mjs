import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const root = process.cwd();
const processes = [];
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env }, stdio: 'ignore' });
  processes.push(child);
  return child;
};
const results = [];
const check = (name, condition) => {
  results.push({ name, passed: Boolean(condition) });
  if (!condition) throw new Error(name);
};

try {
  start('./qnx/build/host/parry_sim', ['--listen', '--bind', '127.0.0.1', '--steps', '10000', '--period-ms', '5000']);
  await new Promise((resolve) => setTimeout(resolve, 400));
  start('node', ['bridge/server.mjs']);
  start(`${root}/node_modules/.bin/next`, ['start', '-p', '3100'], { BRIDGE_URL: 'http://127.0.0.1:8787', NEXT_TELEMETRY_DISABLED: '1' });
  await new Promise((resolve) => setTimeout(resolve, 1400));

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto('http://127.0.0.1:3100/console', { waitUntil: 'networkidle' });
  await page.getByText('connected target', { exact: true }).waitFor();
  const rows = page.locator('[data-seq]');
  await rows.nth(1).waitFor();
  const [firstSeq, secondSeq] = await page.evaluate(() => {
    const elements = Array.from(document.querySelectorAll('[data-seq]')).slice(0, 2);
    elements[0]?.focus();
    return elements.map((element) => element.getAttribute('data-seq'));
  });
  check('Host loopback target is live', Boolean(firstSeq && secondSeq));

  await page.keyboard.press('ArrowDown');
  await page.waitForURL(`**?d=${firstSeq}`);
  check('Arrow key selects the first decision', page.url().includes(`?d=${firstSeq}`));
  await page.keyboard.press('ArrowDown');
  await page.waitForURL(`**?d=${secondSeq}`);
  check('Arrow key moves to the next decision', page.url().includes(`?d=${secondSeq}`));
  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: 'Collision risk' }).waitFor({ state: 'detached' });
  check('Escape closes evidence', await page.getByRole('heading', { name: 'Collision risk' }).count() === 0);
  check('Focus returns to the selected row', await page.evaluate((seq) => document.activeElement?.getAttribute('data-seq') === seq, secondSeq));
  await page.keyboard.press('Enter');
  check('Enter opens decision evidence', page.url().includes(`?d=${secondSeq}`));
  await page.keyboard.press('Escape');

  const run = page.getByRole('button', { name: 'Run', exact: true }).first();
  await run.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Stop scenario' }).waitFor();
  check('Keyboard starts a scenario', true);
  await page.getByRole('button', { name: 'Stop scenario' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Stop scenario' }).waitFor({ state: 'detached' });
  check('Keyboard stops a scenario', true);

  const stress = page.getByRole('switch', { name: /CPU stress/ });
  await stress.focus();
  await page.keyboard.press('Space');
  await page.waitForFunction((element) => element?.getAttribute('aria-checked') === 'true', await stress.elementHandle(), { timeout: 5000 });
  check('Space toggles stress on', await stress.getAttribute('aria-checked') === 'true');
  await page.keyboard.press('Space');
  await page.waitForFunction((element) => element?.getAttribute('aria-checked') === 'false', await stress.elementHandle(), { timeout: 5000 });
  check('Space toggles stress off', await stress.getAttribute('aria-checked') === 'false');
  await browser.close();
} catch (error) {
  results.push({ name: error instanceof Error ? error.message : String(error), passed: false });
  console.error(error);
} finally {
  for (const child of processes.reverse()) child.kill('SIGTERM');
}
console.log(JSON.stringify(results, null, 2));
if (results.some((result) => !result.passed)) process.exit(1);
