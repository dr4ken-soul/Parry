export type Verdict = 'pass' | 'limit' | 'veto';
export type Reason = 'joint_limit' | 'velocity' | 'collision' | 'workspace' | 'payload' | null;

export type DecisionMsg = {
  v: 1;
  t: number;
  seq: number;
  joints: number[];
  vels: number[];
  cmd: number[];
  decision: Verdict;
  risk: number;
  predicted: { overshoot: number[]; collision: number };
  applied: number[] | null;
  reason: Reason;
  latency_ns: number;
  partition: { cpu_pct: number; budget_ns: number };
};

export type LatencyMsg = {
  type: 'latency';
  bucket: number;
  p50: number;
  p99: number;
  p999: number;
  max: number;
  n: number;
};

export type PartitionMsg = {
  type: 'partition';
  guard_pct: number;
  sim_pct: number;
  hog_pct: number | null;
};

export type StatusMsg = {
  type: 'status';
  state: 'connecting' | 'live' | 'replay' | 'offline';
  run_date?: string;
  target?: string;
};

export type ScenarioMsg = {
  type: 'scenario';
  name: string;
  state: 'running' | 'done' | 'stopped' | 'failed';
  elapsed_ms: number;
};

export type SseEvent =
  | { type: 'decision'; msg: DecisionMsg }
  | LatencyMsg
  | PartitionMsg
  | StatusMsg
  | ScenarioMsg;

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const vector = (value: unknown, name: string): number[] => {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(isNumber)) {
    throw new Error(`${name} must contain three finite numbers`);
  }
  return value;
};
const unit = (value: unknown, name: string): number => {
  if (!isNumber(value) || value < 0 || value > 1) throw new Error(`${name} must be between 0 and 1`);
  return value;
};

export function parseDecision(input: unknown): DecisionMsg {
  if (!input || typeof input !== 'object') throw new Error('decision must be an object');
  const value = input as Record<string, unknown>;
  if (value.v !== 1) throw new Error('v must be 1');
  if (!isNumber(value.t) || !isNumber(value.seq) || value.seq < 0) throw new Error('invalid timestamp or sequence');
  if (!['pass', 'limit', 'veto'].includes(String(value.decision))) throw new Error('decision must be pass, limit or veto');
  if (value.reason !== null && !['joint_limit', 'velocity', 'collision', 'workspace', 'payload'].includes(String(value.reason))) {
    throw new Error('invalid reason');
  }
  if (!isNumber(value.latency_ns) || value.latency_ns < 0) throw new Error('latency_ns must be non-negative');
  if (!value.predicted || typeof value.predicted !== 'object') throw new Error('predicted is required');
  const predicted = value.predicted as Record<string, unknown>;
  if (!value.partition || typeof value.partition !== 'object') throw new Error('partition is required');
  const partition = value.partition as Record<string, unknown>;
  if (!isNumber(partition.cpu_pct) || !isNumber(partition.budget_ns)) throw new Error('invalid partition');
  return {
    v: 1,
    t: value.t as number,
    seq: value.seq as number,
    joints: vector(value.joints, 'joints'),
    vels: vector(value.vels, 'vels'),
    cmd: vector(value.cmd, 'cmd'),
    decision: value.decision as Verdict,
    risk: unit(value.risk, 'risk'),
    predicted: {
      overshoot: vector(predicted.overshoot, 'overshoot'),
      collision: unit(predicted.collision, 'collision'),
    },
    applied: value.applied === null ? null : vector(value.applied, 'applied'),
    reason: value.reason as Reason,
    latency_ns: value.latency_ns,
    partition: { cpu_pct: partition.cpu_pct, budget_ns: partition.budget_ns },
  };
}

export function percentile(samples: number[], quantile: number): number {
  if (samples.length === 0) return 0;
  const sorted = samples.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const rank = Math.max(1, Math.min(sorted.length, Math.ceil(quantile * sorted.length)));
  return sorted[rank - 1];
}

export function summariseDecisions(decisions: DecisionMsg[]) {
  return {
    total: decisions.length,
    pass: decisions.filter((item) => item.decision === 'pass').length,
    limit: decisions.filter((item) => item.decision === 'limit').length,
    veto: decisions.filter((item) => item.decision === 'veto').length,
    latestSeq: decisions.reduce((latest, item) => Math.max(latest, item.seq), 0),
  };
}
