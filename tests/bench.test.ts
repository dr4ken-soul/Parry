import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runHostBenchmark, writeBenchmarkResults } from '../bench/run-host.mjs';
import type { BenchmarkResult } from '../bench/run-host.mjs';
import { nearestRankPercentile, summariseSamples } from '../bench/stats.mjs';

describe('host benchmark statistics', () => {
  it('computes nearest-rank percentiles from all raw samples without interpolation', () => {
    const samples = Array.from({ length: 1_000 }, (_, index) => 1_000 - index);
    expect(nearestRankPercentile(samples, 0.5)).toBe(500);
    expect(nearestRankPercentile(samples, 0.99)).toBe(990);
    expect(nearestRankPercentile(samples, 0.999)).toBe(999);
    expect(summariseSamples([4, 1, 3, 2])).toEqual({
      samples: 4, p50_ns: 2, p99_ns: 4, p999_ns: 4, max_ns: 4,
    });
    expect(samples[0]).toBe(1_000);
    expect(() => summariseSamples([])).toThrow('raw samples');
    expect(() => summariseSamples([1, Number.NaN])).toThrow('finite');
  });
});

describe('actual host benchmark runs', () => {
  it('times real work, excludes warmup, and writes only an actual linux-baseline result', () => {
    let calls = 0;
    const workload = () => {
      calls += 1;
      return Math.sqrt(calls);
    };
    const { result, rawSamples } = runHostBenchmark({
      samples: 64,
      warmup: 4,
      workload,
      now: () => new Date('2026-12-09T00:00:00.000Z'),
    });

    expect(calls).toBe(68);
    expect(rawSamples).toHaveLength(64);
    expect(rawSamples.every((sample) => Number.isInteger(sample) && sample >= 0)).toBe(true);
    expect(result).toMatchObject({
      generated: '2026-12-09T00:00:00.000Z',
      target: 'linux-baseline',
      source: 'actual-host-run',
      ...summariseSamples(rawSamples),
    });
    expect(JSON.stringify(result).toLowerCase()).not.toContain('qnx');

    const directory = mkdtempSync(join(tmpdir(), 'parry-bench-'));
    try {
      const output = join(directory, 'results.json');
      writeBenchmarkResults(result, output);
      expect(JSON.parse(readFileSync(output, 'utf8'))).toEqual(result);

      const rejected = join(directory, 'rejected.json');
      const nonLinuxResult = { ...result, target: 'qnx-8.0-qemu-x86_64' } as unknown as BenchmarkResult;
      expect(() => writeBenchmarkResults(nonLinuxResult, rejected)).toThrow('linux-baseline');
      expect(existsSync(rejected)).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
