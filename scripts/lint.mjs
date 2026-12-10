import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const sourceRoots = ['app', 'components', 'lib'];
const extensions = new Set(['.ts', '.tsx', '.js', '.mjs', '.css']);

function filesUnder(directory) {
  const absolute = path.join(root, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute).flatMap((entry) => {
    const file = path.join(absolute, entry);
    return statSync(file).isDirectory() ? filesUnder(path.relative(root, file)) : [file];
  }).filter((file) => extensions.has(path.extname(file)));
}

const files = sourceRoots.flatMap(filesUnder);
const forbidden = [
  [/prefers-reduced-motion|useReducedMotion|motion-reduce|motionSafe/, 'Motion must remain always on; no reduced-motion branch is permitted.'],
  [/from ['"](?:lucide-react|react-icons|@heroicons)/, 'Use hand-authored inline SVG icons, not an icon package.'],
  [/\bTODO\b|\bFIXME\b/, 'Resolve implementation placeholders before shipping.'],
  [/ghp_[A-Za-z0-9]+|gsk_[A-Za-z0-9]+|sk_live_[A-Za-z0-9]+/, 'A credential-shaped literal was found. Remove it and use local environment configuration.'],
];

for (const file of files) {
  const content = readFileSync(file, 'utf8');
  for (const [pattern, message] of forbidden) {
    if (pattern.test(content)) errors.push(`${path.relative(root, file)}: ${message}`);
  }
}

const required = [
  'app/page.tsx', 'app/console/page.tsx', 'app/benchmarks/page.tsx', 'app/docs/page.tsx',
  'app/api/stream/route.ts', 'app/api/control/route.ts',
  'assets/a1-hero-metal-macro.jpg', 'assets/a2-beat-read-gate-capsule.jpg',
  'assets/a3-beat-predict-trajectory-cone.jpg', 'assets/a4-beat-decide-arrow-deflection.jpg',
  'assets/parry-logo.png', 'assets/parry-favicon.png', '.env.example',
  'public/scene/a5-machine-line.glb', 'public/scene/a6-machine-line-poster.jpg',
];
for (const file of required) {
  if (!existsSync(path.join(root, file))) errors.push(`${file}: required project file is missing.`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Parry lint passed across ${files.length} source files.`);
