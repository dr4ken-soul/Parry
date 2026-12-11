// Verifies the public server-target path: a visitor with no local QNX or bridge can switch
// the console onto a server-run guard, run a scenario and see a real veto with evidence.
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
const check = (name, condition, detail = '') => {
  results.push({ name, passed: Boolean(condition), detail });
  if (!condition) throw new Error(`${name}${detail ? `: ${detail}` : ''}`);
};

let browser;
try {
  start(`${root}/node_modules/.bin/next`, ['start', '-p', '3220'], { BRIDGE_URL: 'http://127.0.0.1:1', NEXT_TELEMETRY_DISABLED: '1' });
  await new Promise((resolve) => setTimeout(resolve, 2500));

  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('http://127.0.0.1:3220/console', { waitUntil: 'networkidle' });

  // Default state is the labelled fixture.
  await page.getByText('Bridge offline', { exact: false }).waitFor({ timeout: 15000 });
  check('Console starts in labelled REPLAY', true);
  const replayRunDisabled = await page.getByRole('button', { name: 'Run', exact: true }).first().isDisabled();
  check('Scenario controls are disabled in REPLAY', replayRunDisabled);

  // A visitor switches on the server target.
  const serverSwitch = page.getByRole('switch', { name: /Run the server target/ });
  await serverSwitch.click();
  await page.waitForFunction(() => document.body.innerText.includes('SERVER LIVE'), null, { timeout: 20000 });
  check('SERVER LIVE strip is shown', true);

  await page.waitForFunction(() => document.querySelectorAll('[data-seq]').length > 0, null, { timeout: 20000 });
  check('Server target streams decisions', (await page.locator('[data-seq]').count()) > 0);

  const targetText = await page.locator('[aria-label="Connection status"]').innerText();
  check('Target is labelled with the running engine', /host-simulator|server-guard/i.test(targetText), targetText);

  // The visitor runs the collision scenario and must see a real veto.
  const collisionRow = page.getByText('collision', { exact: true }).locator('../..');
  await collisionRow.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-decision="veto"]').length > 0, null, { timeout: 25000 });
  check('Collision scenario produces a veto', (await page.locator('[data-decision="veto"]').count()) > 0);

  // The visitor can toggle CPU stress.
  const stress = page.getByRole('switch', { name: /CPU stress/ });
  const stressEnabled = await stress.isEnabled();
  check('CPU stress is enabled with the server target', stressEnabled);
  await stress.click();
  await page.waitForFunction(() => document.querySelector('[role="switch"][aria-label], [role="switch"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 10000 });
  check('CPU stress toggles on', await stress.getAttribute('aria-checked') === 'true');

  check('No browser runtime errors', errors.length === 0, errors.join('\n'));
  await browser.close();
  browser = undefined;
} catch (error) {
  results.push({ name: error instanceof Error ? error.message : String(error), passed: false });
  console.error(error);
} finally {
  if (browser) await browser.close();
  for (const child of processes.reverse()) child.kill('SIGTERM');
}
console.log(JSON.stringify(results, null, 2));
if (results.some((result) => !result.passed)) process.exit(1);
