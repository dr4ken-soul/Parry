const VERDICTS = new Set(['pass', 'limit', 'veto']);
const REASONS = new Set(['joint_limit', 'velocity', 'collision', 'workspace', 'payload']);

const finite = (value) => typeof value === 'number' && Number.isFinite(value);

function vector(value, name) {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(finite)) {
    throw new Error(`${name} must contain three finite numbers`);
  }
  return [...value];
}

function unit(value, name) {
  if (!finite(value) || value < 0 || value > 1) {
    throw new Error(`${name} must be between 0 and 1`);
  }
  return value;
}

/** Validate and normalize a DecisionMsg without trusting target input. */
export function parseDecision(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('decision must be an object');
  }
  const value = input;
  if (value.v !== 1) throw new Error('v must be 1');
  if (!finite(value.t) || !finite(value.seq) || value.seq < 0) {
    throw new Error('invalid timestamp or sequence');
  }
  if (!VERDICTS.has(value.decision)) throw new Error('decision must be pass, limit or veto');
  if (value.reason !== null && !REASONS.has(value.reason)) throw new Error('invalid reason');
  if (!finite(value.latency_ns) || value.latency_ns < 0) {
    throw new Error('latency_ns must be non-negative');
  }
  if (!value.predicted || typeof value.predicted !== 'object') throw new Error('predicted is required');
  if (!value.partition || typeof value.partition !== 'object') throw new Error('partition is required');

  return {
    v: 1,
    t: value.t,
    seq: value.seq,
    joints: vector(value.joints, 'joints'),
    vels: vector(value.vels, 'vels'),
    cmd: vector(value.cmd, 'cmd'),
    decision: value.decision,
    risk: unit(value.risk, 'risk'),
    predicted: {
      overshoot: vector(value.predicted.overshoot, 'overshoot'),
      collision: unit(value.predicted.collision, 'collision'),
    },
    applied: value.applied === null ? null : vector(value.applied, 'applied'),
    reason: value.reason,
    latency_ns: value.latency_ns,
    partition: {
      cpu_pct: finite(value.partition.cpu_pct) ? value.partition.cpu_pct : (() => { throw new Error('invalid partition'); })(),
      budget_ns: finite(value.partition.budget_ns) ? value.partition.budget_ns : (() => { throw new Error('invalid partition'); })(),
    },
  };
}

export function filterDecisions(decisions, verdict) {
  if (verdict !== null && !VERDICTS.has(verdict)) throw new Error('unknown verdict filter');
  return verdict === null ? [...decisions] : decisions.filter((decision) => decision.decision === verdict);
}

/** Incremental JSONL parser. Empty lines are framing, not malformed messages. */
export class JsonlDecisionParser {
  constructor() {
    this.buffer = '';
    this.acceptedLines = 0;
    this.malformedLines = 0;
    this.errors = [];
  }

  push(chunk) {
    if (typeof chunk !== 'string') throw new TypeError('chunk must be a string');
    this.buffer += chunk;
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() ?? '';
    return lines.flatMap((line) => this.#parseLine(line));
  }

  end() {
    const remainder = this.buffer;
    this.buffer = '';
    return remainder ? this.#parseLine(remainder) : [];
  }

  #parseLine(line) {
    const text = line.endsWith('\r') ? line.slice(0, -1) : line;
    if (!text.trim()) return [];
    try {
      const decision = parseDecision(JSON.parse(text));
      this.acceptedLines += 1;
      return [decision];
    } catch (error) {
      this.malformedLines += 1;
      this.errors.push(error instanceof Error ? error.message : String(error));
      return [];
    }
  }
}
