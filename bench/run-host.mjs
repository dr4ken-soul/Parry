import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { summariseSamples } from './stats.mjs';

function hostWorkload() {
  let state = 0.125;
  return () => {
    for (let joint = 0; joint < 3; joint += 1) {
      const command = Math.sin(state + joint * 0.25) * 0.5;
      const velocity = Math.cos(state * 0.5 + joint) * 0.05;
      state = Math.max(-1, Math.min(1, state + command * 0.001 + velocity * 0.0001));
    }
    return state;
  };
}

export function runHostBenchmark({ samples = 10_000, warmup = 1_000, workload = hostWorkload(), now = () => new Date() } = {}) {
  if (process.platform !== 'linux') throw new Error('Host benchmark writes a linux-baseline only on Linux');
  if (!Number.isInteger(samples) || samples <= 0) throw new Error('samples must be a positive integer');
  if (!Number.isInteger(warmup) || warmup < 0) throw new Error('warmup must be a non-negative integer');
  if (typeof workload !== 'function') throw new Error('workload must be a function');

  for (let index = 0; index < warmup; index += 1) workload();
  const rawSamples = new Array(samples);
  let observed = 0;
  for (let index = 0; index < samples; index += 1) {
    const started = process.hrtime.bigint();
    const value = workload();
    rawSamples[index] = Number(process.hrtime.bigint() - started);
    if (typeof value === 'number' && Number.isFinite(value)) observed += value;
  }
  // Keep the workload result observable without including it in benchmark evidence.
  if (!Number.isFinite(observed)) throw new Error('workload produced a non-finite aggregate');

  const statistics = summariseSamples(rawSamples);
  const result = {
    generated: now().toISOString(),
    target: 'linux-baseline',
    source: 'actual-host-run',
    ...statistics,
    warmup,
    measurement: 'process.hrtime.bigint',
    workload: 'host-javascript-arithmetic',
    host: { platform: process.platform, arch: process.arch, node: process.version },
    scenarios: { host_workload: { ...statistics } },
  };
  return { result, rawSamples };
}

export function writeBenchmarkResults(result, destination) {
  if (!result || result.target !== 'linux-baseline') {
    throw new Error('Benchmark output target must be linux-baseline');
  }
  if (result.source !== 'actual-host-run') {
    throw new Error('Benchmark output must come from an actual host run');
  }
  if (!Number.isInteger(result.samples) || result.samples <= 0) {
    throw new Error('Benchmark output requires measured raw samples');
  }
  for (const field of ['p50_ns', 'p99_ns', 'p999_ns', 'max_ns']) {
    if (!Number.isFinite(result[field]) || result[field] < 0) throw new Error(`Invalid ${field}`);
  }
  const output = resolve(destination);
  const temporary = `${output}.${process.pid}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
    renameSync(temporary, output);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

function argumentValue(args, name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const samples = Number(argumentValue(args, '--samples', 10_000));
  const scenarioSteps = Number(argumentValue(args, '--scenario-steps', 200));
  const output = resolve(argumentValue(args, '--output', 'bench/results.json'));
  const build = spawnSync('make', ['-C', 'qnx', 'all'], { cwd: process.cwd(), stdio: 'inherit' });
  if (build.status !== 0) throw new Error('Native guard build failed');
  const run = spawnSync('./qnx/build/host/parry_latency', [
    '--samples', String(samples),
    '--scenario-steps', String(scenarioSteps),
    '--output', output,
  ], { cwd: process.cwd(), stdio: 'inherit' });
  if (run.status !== 0) throw new Error('Native guard benchmark failed');
  const result = JSON.parse(readFileSync(output, 'utf8'));
  if (result.target !== 'linux-baseline' || result.source !== 'actual-host-run' || result.workload !== 'qnx/parry/guard.c+qnx/model/model.c') {
    throw new Error('Native benchmark produced an invalid evidence record');
  }
  console.log(JSON.stringify(result, null, 2));
}
