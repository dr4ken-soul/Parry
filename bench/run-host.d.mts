import type { BenchmarkStatistics } from './stats.mjs';

export interface BenchmarkResult extends BenchmarkStatistics {
  generated: string;
  target: 'linux-baseline';
  source: 'actual-host-run';
  warmup: number;
  measurement: 'process.hrtime.bigint';
  workload: string;
  host: { platform: string; arch: string; node: string };
  scenarios: Record<string, BenchmarkStatistics>;
}
export function runHostBenchmark(options?: {
  samples?: number;
  warmup?: number;
  workload?: () => unknown;
  now?: () => Date;
}): { result: BenchmarkResult; rawSamples: number[] };
export function writeBenchmarkResults(result: BenchmarkResult, destination: string): void;
