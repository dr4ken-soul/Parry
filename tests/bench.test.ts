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

describe('published QNX target measurements', () => {
  const host = JSON.parse(readFileSync(join(process.cwd(), 'bench', 'results.json'), 'utf8'));
  const qnx = JSON.parse(readFileSync(join(process.cwd(), 'bench', 'results-qnx.json'), 'utf8'));
  const stress = JSON.parse(readFileSync(join(process.cwd(), 'bench', 'results-qnx-sched.json'), 'utf8'));

  it('is an actual QNX run measured with ClockCycles, not a host result', () => {
    expect(qnx.target).toBe('qnx-8.0-qemu-x86_64');
    expect(qnx.source).toBe('actual-qnx-run');
    expect(qnx.latency_clock).toBe('ClockCycles');
    expect(qnx.workload).toBe(host.workload);
    expect(qnx.samples).toBe(10_000);
    expect(host.latency_clock).not.toBe('ClockCycles');
  });

  it('keeps percentiles ordered and inside the sample budget', () => {
    for (const run of [qnx, stress]) {
      expect(run.p50_ns).toBeGreaterThan(0);
      expect(run.p99_ns).toBeGreaterThanOrEqual(run.p50_ns);
      expect(run.p999_ns).toBeGreaterThanOrEqual(run.p99_ns);
      expect(run.max_ns).toBeGreaterThanOrEqual(run.p999_ns);
    }
    expect(qnx.budget_ns).toBe(100_000);
  });

  it('produces the same verdicts on the QNX target as on the host', () => {
    // The latency percentiles differ between the two targets by definition; the guard's
    // decisions must not.
    const verdicts = (run: { scenarios: Record<string, Record<string, unknown>> }, scenario: string) => ({
      samples: run.scenarios[scenario].samples,
      pass: run.scenarios[scenario].pass,
      limit: run.scenarios[scenario].limit,
      veto: run.scenarios[scenario].veto,
      stress_active: run.scenarios[scenario].stress_active,
    });
    for (const scenario of ['baseline_safe', 'joint_limit', 'collision', 'cpu_stress']) {
      expect(verdicts(qnx, scenario)).toEqual(verdicts(host, scenario));
    }
  });

  it('labels the scheduling strategy honestly for QNX 8.0', () => {
    expect(stress.source).toBe('actual-qnx-sched-stress-run');
    expect(stress.target).toBe('qnx-8.0-qemu-x86_64');
    expect(stress.strategy).toBe('priority-scheduling-not-aps');
    expect(stress.guard_policy).toBe('SCHED_SPORADIC');
    expect(stress.hog_policy).toBe('SCHED_RR');
    expect(stress.guard_priority).toBeGreaterThan(stress.hog_priority);
    expect(stress.latency_clock).toBe('ClockCycles');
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
