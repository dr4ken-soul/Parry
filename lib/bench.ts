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

export function readBenchResults(): BenchResults | null {
  const file = path.join(process.cwd(), 'bench', 'results.json');
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as BenchResults;
    if (!parsed.generated || !parsed.target || !Number.isFinite(parsed.samples)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const micros = (nanoseconds: number) => (nanoseconds / 1000).toFixed(1);
