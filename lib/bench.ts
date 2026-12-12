import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type BenchResults = {
  generated: string;
  target: 'qnx-8.0-qemu-x86_64' | 'linux-baseline';
  samples: number;
  p50_ns: number;
  p99_ns: number;
  p999_ns: number;
  max_ns: number;
  scenarios?: Record<string, unknown>;
  runs?: BenchResults[];
};

export type SchedStressResults = {
  source: string;
  target: string;
  strategy: string;
  workload: string;
  latency_clock: string;
  guard_policy: string;
  guard_priority: number;
  hog_policy: string;
  hog_priority: number;
  guard_budget_ns: number;
  guard_period_ns: number;
  samples: number;
  p50_ns: number;
  p99_ns: number;
  p999_ns: number;
  max_ns: number;
};

function readJson<T>(name: string): T | null {
  const file = path.join(process.cwd(), 'bench', name);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

/**
 * Reads the measured benchmark artifacts. The Linux baseline and the QNX target run are
 * separate files because each is produced by an actual run of the native C harness; a
 * target with no measured run is simply absent rather than filled with a placeholder.
 */
export function readBenchResults(): BenchResults | null {
  const runs: BenchResults[] = [];
  const linux = readJson<BenchResults>('results.json');
  const qnx = readJson<BenchResults>('results-qnx.json');
  if (linux) runs.push(linux);
  if (qnx) runs.push(qnx);
  if (runs.length === 0) return null;
  if (runs.length === 1) return runs[0];
  return { ...runs[0], runs };
}

/** The scheduling stress run: the guard under SCHED_SPORADIC against a low-priority hog. */
export function readSchedStressResults(): SchedStressResults | null {
  const result = readJson<SchedStressResults>('results-qnx-sched.json');
  if (!result || !result.target || !Number.isFinite(result.samples)) return null;
  return result;
}

export const micros = (nanoseconds: number) => (nanoseconds / 1000).toFixed(1);
