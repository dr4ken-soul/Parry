import { describe, expect, it } from 'vitest';
import { parseDecision } from '../lib/contracts';
import { initialStreamState, streamReducer } from '../lib/stream';

const decision = (seq: number, verdict: 'pass' | 'limit' | 'veto' = 'pass') => parseDecision({
  v: 1, t: seq, seq, joints: [0, 0, 0], vels: [0, 0, 0], cmd: [0, 0, 0],
  decision: verdict, risk: verdict === 'pass' ? 0.1 : 0.9,
  predicted: { overshoot: [0, 0, 0], collision: verdict === 'veto' ? 0.9 : 0 },
  applied: verdict === 'limit' ? [0, 0, 0] : null,
  reason: verdict === 'pass' ? null : 'collision', latency_ns: 1000 + seq,
  partition: { cpu_pct: 20, budget_ns: 100000 },
});

describe('console stream state', () => {
  it('drops stale events and prepends live decisions newest first', () => {
    const first = streamReducer(initialStreamState, { type: 'decision', decision: decision(1) });
    const stale = streamReducer(first, { type: 'decision', decision: decision(1) });
    expect(stale.decisions).toHaveLength(1);
    const next = streamReducer(stale, { type: 'decision', decision: decision(2, 'veto') });
    expect(next.decisions.map((item) => item.seq)).toEqual([2, 1]);
    expect(next.counts.veto).toBe(1);
  });

  it('filters independently of the live stream', () => {
    let state = streamReducer(initialStreamState, { type: 'decision', decision: decision(1, 'pass') });
    state = streamReducer(state, { type: 'decision', decision: decision(2, 'veto') });
    state = streamReducer(state, { type: 'filter', filter: 'veto' });
    expect(state.filter).toBe('veto');
    state = streamReducer(state, { type: 'decision', decision: decision(3, 'pass') });
    expect(state.decisions).toHaveLength(3);
    expect(state.filter).toBe('veto');
  });

  it('tracks reconnects without discarding evidence', () => {
    let state = streamReducer(initialStreamState, { type: 'decision', decision: decision(4) });
    state = streamReducer(state, { type: 'connection', connection: 'reconnecting' });
    expect(state.decisions[0].seq).toBe(4);
    expect(state.connection).toBe('reconnecting');
  });
});
