import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIXTURE_RUN_DATE = '2026-12-09';

function fixtureDecision(seq) {
  const phase = (seq - 1) % 3;
  const base = {
    v: 1,
    t: 1_000_000_000 + (seq - 1) * 20_000_000,
    seq,
    joints: [0.2 + seq * 0.005, -0.4 + seq * 0.004, 0.7 - seq * 0.003],
    vels: [0.08, -0.05, 0.04],
    cmd: [0.22 + seq * 0.005, -0.38 + seq * 0.004, 0.68 - seq * 0.003],
    risk: 0.04,
    predicted: { overshoot: [0.005, 0.002, 0.001], collision: 0.01 },
    applied: null,
    reason: null,
    latency_ns: 38_000 + (seq % 4) * 1_300,
    partition: { cpu_pct: 14 + seq * 0.2, budget_ns: 100_000 },
    source: 'REPLAY',
    fixture_only: true,
    run_date: FIXTURE_RUN_DATE,
  };

  if (phase === 1) {
    return {
      ...base,
      cmd: [1.7, base.cmd[1], base.cmd[2]],
      decision: 'limit',
      risk: 0.72,
      predicted: { overshoot: [0.32, 0.01, 0.005], collision: 0.08 },
      applied: [1.35, base.cmd[1], base.cmd[2]],
      reason: 'joint_limit',
      latency_ns: 56_000 + (seq % 4) * 1_400,
    };
  }
  if (phase === 2) {
    return {
      ...base,
      cmd: [base.cmd[0], -1.2, 1.4],
      decision: 'veto',
      risk: 0.96,
      predicted: { overshoot: [0.02, 0.4, 0.31], collision: 0.93 },
      reason: 'collision',
      latency_ns: 69_000 + (seq % 4) * 1_500,
    };
  }
  return { ...base, decision: 'pass' };
}

/** Fixed inputs and fixed timestamps: no randomness or wall-clock data. */
export function generateFixture() {
  const header = {
    type: 'replay',
    v: 1,
    source: 'REPLAY',
    fixture_only: true,
    run_date: FIXTURE_RUN_DATE,
    description: 'Deterministic fixture-only values; not measured target telemetry.',
  };
  const decisions = Array.from({ length: 12 }, (_, index) => fixtureDecision(index + 1));
  return `${[header, ...decisions].map((row) => JSON.stringify(row)).join('\n')}\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const destination = fileURLToPath(new URL('./sample-run.jsonl', import.meta.url));
  writeFileSync(destination, generateFixture(), 'utf8');
  console.log(`Wrote deterministic REPLAY fixture to ${destination}`);
}
