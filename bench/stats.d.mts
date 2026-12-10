export interface BenchmarkStatistics {
  samples: number;
  p50_ns: number;
  p99_ns: number;
  p999_ns: number;
  max_ns: number;
}
export function nearestRankPercentile(samples: number[], quantile: number): number;
export function summariseSamples(samples: number[]): BenchmarkStatistics;
