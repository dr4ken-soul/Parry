// Render full-resolution proof stills without rendering a complete scene.
// usage: PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers node demo-video/src/proof-mg.mjs
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(ROOT, 'stills', 'mg');
await mkdir(OUT, { recursive: true });
const proofs = {
  hook: [0.3, 3.1, 5.0], stakes: [1.0, 8.0, 13.0], diagram: [2.5, 6.0, 9.0],
  terminal: [2.0, 6.8, 7.9], data: [1.5, 5.0, 8.5], arch: [2.0, 5.0, 7.5],
  scope: [1.5, 4.0, 10.0], end: [2.5, 6.0, 18.0],
};
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--force-device-scale-factor=1'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await page.goto('file://' + path.join(HERE, 'mg', 'index.html'));
await page.waitForFunction(() => Array.isArray(window.SCENES));
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
await page.evaluate(() => document.fonts.ready);
for (const [scene, times] of Object.entries(proofs)) {
  for (const t of times) {
    await page.evaluate(([s, tt]) => window.seek(s, tt), [scene, t]);
    const file = path.join(OUT, `${scene}-${String(t).replace('.', '_')}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
}
await browser.close();
