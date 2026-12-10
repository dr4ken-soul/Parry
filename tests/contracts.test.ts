import { describe, expect, it } from 'vitest';
import { parseDecision, percentile, summariseDecisions } from '../lib/contracts';

const valid = {
  v: 1, t: 100, seq: 7,
  joints: [0.1, 0.2, 0.3], vels: [0, 0, 0], cmd: [0.1, 0.2, 0.3],
  decision: 'veto', risk: 0.96,
  predicted: { overshoot: [0, 0.4, 0], collision: 0.91 },
  applied: null, reason: 'collision', latency_ns: 42000,
  partition: { cpu_pct: 18, budget_ns: 100000 },
};

describe('telemetry contracts', () => {
  it('accepts a valid decision and rejects malformed decisions', () => {
    expect(parseDecision(valid).seq).toBe(7);
    expect(() => parseDecision({ ...valid, decision: 'maybe' })).toThrow('decision');
    expect(() => parseDecision({ ...valid, joints: [1, 2] })).toThrow('joints');
    expect(() => parseDecision({ ...valid, risk: 2 })).toThrow('risk');
  });

  it('uses nearest-rank percentiles over raw samples', () => {
    expect(percentile([10, 20, 30, 40], 0.5)).toBe(20);
    expect(percentile([10, 20, 30, 40], 0.99)).toBe(40);
    expect(percentile([], 0.99)).toBe(0);
  });

  it('summarises verdicts without inventing latency', () => {
    expect(summariseDecisions([parseDecision(valid), parseDecision({ ...valid, seq: 8, decision: 'pass', reason: null })])).toEqual({
      total: 2, pass: 1, limit: 0, veto: 1, latestSeq: 8,
    });
    expect(summariseDecisions([]).latestSeq).toBe(0);
  });
});
