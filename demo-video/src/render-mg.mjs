// Deterministic frame renderer for the motion-graphics scenes.
//
// The page is never played: for every frame the renderer seeks the scene to an exact
// time and takes a screenshot, so the output is reproducible frame for frame.
//
// usage: node demo-video/src/render-mg.mjs [scene ...]
import { chromium } from 'playwright';
import { mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FPS = 30;

// Scene name -> duration in seconds. These are the film's motion-graphics beats.
const SCENES = {
  hook: 7.6,      // S1  00.0 - 07.6
  stakes: 14.4,   // S2  07.6 - 22.0
  diagram: 9.5,   // S3  22.0 - 31.5
  terminal: 8.0,  // S6  81.0 - 89.0
  data: 9.0,      // S6  95.0 - 104.0
  arch: 8.0,      // S7  104.0 - 112.0
  scope: 12.0,    // S7  112.0 - 124.0
  end: 19.5,      // S8  130.5 - 150.0
};

const wanted = process.argv.slice(2).filter((a) => SCENES[a]);
if (!wanted.length) throw new Error(`pass at least one scene: ${Object.keys(SCENES).join(' ')}`);

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--force-device-scale-factor=1'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
await page.goto('file://' + path.join(HERE, 'mg', 'index.html'));
await page.waitForFunction(() => Array.isArray(window.SCENES) && window.SCENES.length > 0);
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
await page.evaluate(() => document.fonts.ready);

for (const name of wanted) {
  const dur = SCENES[name];
  const frames = Math.round(dur * FPS);
  const dir = path.join(ROOT, 'captures', `mg-${name}`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const started = Date.now();
  for (let i = 0; i < frames; i++) {
    const t = i / FPS;
    await page.evaluate(([n, tt]) => window.seek(n, tt), [name, t]);
    await page.screenshot({ path: path.join(dir, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 });
    if (i % 60 === 0) process.stdout.write(`  ${name} ${i}/${frames}\n`);
  }
  const out = path.join(ROOT, 'captures', `mg-${name}.mp4`);
  await new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-framerate', String(FPS),
      '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
      '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', out]);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg ' + code))));
    ff.stderr.on('data', (d) => process.stderr.write(d));
  });
  const count = (await readdir(dir)).length;
  console.log(`${name}: ${count} frames -> ${out} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
  await rm(dir, { recursive: true, force: true });   // keep the disk small
}

await browser.close();
console.log('MG RENDER OK');
