import { DecisionMsg, LatencyMsg, PartitionMsg, parseDecision } from './contracts';

export const REPLAY_RUN_DATE = '2026-12-09';
export const REPLAY_SOURCE = 'Bundled REPLAY fixture — illustrative values, not a measured run';

const fixture = [
  { seq: 1041, decision: 'pass', reason: null, risk: 0.08, cmd: [0.12, -0.08, 0.04], overshoot: [0.01, 0.01, 0], collision: 0.02, latency_ns: 31800 },
  { seq: 1042, decision: 'pass', reason: null, risk: 0.12, cmd: [0.15, -0.05, 0.06], overshoot: [0.01, 0.02, 0.01], collision: 0.04, latency_ns: 32600 },
  { seq: 1043, decision: 'limit', reason: 'joint_limit', risk: 0.71, cmd: [1.9, -0.05, 0.06], overshoot: [0.42, 0.02, 0.01], collision: 0.1, latency_ns: 34900, applied: [1.57, -0.05, 0.06] },
  { seq: 1044, decision: 'pass', reason: null, risk: 0.14, cmd: [0.2, -0.03, 0.08], overshoot: [0.01, 0.02, 0.01], collision: 0.04, latency_ns: 32100 },
  { seq: 1045, decision: 'veto', reason: 'collision', risk: 0.96, cmd: [0.8, 0.4, 0.3], overshoot: [0.2, 0.16, 0.09], collision: 0.94, latency_ns: 33700 },
] as const;

export const REPLAY_DECISIONS: DecisionMsg[] = fixture.map((item) => parseDecision({
  v: 1,
  t: item.seq * 1000000,
  seq: item.seq,
  joints: [0.1, -0.1, 0.05],
  vels: [0.02, 0.01, -0.01],
  cmd: item.cmd,
  decision: item.decision,
  risk: item.risk,
  predicted: { overshoot: item.overshoot, collision: item.collision },
  applied: 'applied' in item ? item.applied : null,
  reason: item.reason,
  latency_ns: item.latency_ns,
  partition: { cpu_pct: 18.4, budget_ns: 100000 },
}));

// Hero vignette: the third arriving decision is the signature veto.
REPLAY_DECISIONS.sort((a, b) => {
  const order = [1041, 1042, 1045, 1043, 1044];
  return order.indexOf(a.seq) - order.indexOf(b.seq);
});

export const REPLAY_LATENCY: LatencyMsg = {
  type: 'latency', bucket: 34000, p50: 32100, p99: 34900, p999: 34900, max: 34900, n: REPLAY_DECISIONS.length,
};

export const REPLAY_PARTITION: PartitionMsg = { type: 'partition', guard_pct: 18.4, sim_pct: 42.8, hog_pct: null };
