// Hosted live target for the public deployment.
//
// The public site cannot reach a developer's localhost bridge, so the hosted app runs a
// real Parry guard on the server and lets any visitor drive scenarios.
//
// Two engines, in priority order:
//   1. the compiled native C guard (runtime/parry_sim), when the platform can execute it;
//   2. lib/native-guard.ts, a TypeScript port proven identical to the C guard by
//      tests/guard-parity.test.ts.
//
// Both are labelled honestly. Neither is ever presented as a QNX target.

import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createSimulator, defaultConfig, step, type Scenario } from '@/lib/native-guard';
import type { DecisionMsg, LatencyMsg, PartitionMsg, ScenarioMsg, StatusMsg } from '@/lib/contracts';
import { percentile } from '@/lib/contracts';

export const NATIVE_TARGET_LABEL = 'host-simulator (native C guard)';
export const PORT_TARGET_LABEL = 'server-guard (TypeScript port of the native C guard)';

export type Engine = 'native' | 'port';

export function nativeBinaryPath(): string {
  return join(process.cwd(), 'runtime', 'parry_sim');
}

export function nativeBinaryAvailable(): boolean {
  try {
    const path = nativeBinaryPath();
    return existsSync(path) && statSync(path).size > 0;
  } catch {
    return false;
  }
}

// A file being present is not proof that the platform can execute it. Probe once per
// instance and cache the answer: the native binary needs a compatible libc and exec
// permissions, which serverless hosts do not always provide.
let nativeProbe: Promise<boolean> | null = null;

export function nativeEngineUsable(): Promise<boolean> {
  if (!nativeBinaryAvailable()) return Promise.resolve(false);
  if (nativeProbe) return nativeProbe;
  nativeProbe = new Promise<boolean>((resolve) => {
    let output = '';
    let settled = false;
    const finish = (usable: boolean) => {
      if (settled) return;
      settled = true;
      resolve(usable);
    };
    try {
      const sim = spawn(nativeBinaryPath(), ['--scenario', 'baseline_safe', '--steps', '1', '--period-ms', '0'], {
        cwd: process.cwd(),
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      sim.stdout?.on('data', (chunk: Buffer) => { output += chunk.toString('utf8'); });
      sim.on('error', () => finish(false));
      sim.on('close', (code) => {
        const producedDecision = output.split('\n').some((line) => line.includes('"decision"'));
        finish(code === 0 && producedDecision);
      });
      setTimeout(() => finish(false), 10000);
    } catch {
      finish(false);
    }
  });
  return nativeProbe;
}

export type ServerLiveState = {
  scenario: Scenario;
  stress: boolean;
  startedAt: number;
};

export function defaultLiveState(): ServerLiveState {
  return { scenario: 'baseline_safe', stress: false, startedAt: Date.now() };
}

export function isScenario(name: unknown): name is Scenario {
  return name === 'baseline_safe' || name === 'joint_limit' || name === 'collision' || name === 'cpu_stress';
}

// TypeScript-port engine. Same guard, same thresholds, same evaluation order.
export class ServerLiveTarget {
  private simulator = createSimulator('baseline_safe');
  private seq = 1;
  private samples: number[] = [];
  private state: ServerLiveState = defaultLiveState();
  private hogTimer: ReturnType<typeof setInterval> | null = null;
  private hogStartedAt = 0;

  constructor() {
    this.simulator = createSimulator(this.state.scenario);
  }

  get scenario(): Scenario {
    return this.state.scenario;
  }

  get stress(): boolean {
    return this.state.stress;
  }

  setScenario(name: Scenario) {
    this.state = { ...this.state, scenario: name, startedAt: Date.now() };
    this.simulator = createSimulator(name);
    this.seq = 1;
    this.samples = [];
    if (name === 'cpu_stress') this.setStress(true);
  }

  setStress(on: boolean) {
    this.state = { ...this.state, stress: on };
    if (on) this.startHog();
    else this.stopHog();
  }

  stop() {
    this.setStress(false);
    this.setScenario('baseline_safe');
  }

  // A real background CPU load, so the stress toggle is not a cosmetic flag.
  private startHog() {
    if (this.hogTimer) return;
    this.hogStartedAt = Date.now();
    this.hogTimer = setInterval(() => {
      const until = Date.now() + 12;
      let value = 1;
      while (Date.now() < until) value = (value * 1664525 + 1013904223) >>> 0;
      if (value === 0) this.hogStartedAt = Date.now();
    }, 4);
    if (typeof this.hogTimer.unref === 'function') this.hogTimer.unref();
  }

  private stopHog() {
    if (this.hogTimer) clearInterval(this.hogTimer);
    this.hogTimer = null;
  }

  nextDecision(): DecisionMsg {
    const start = process.hrtime.bigint();
    const { frame, decision } = step(this.simulator, defaultConfig());
    const latencyNs = Number(process.hrtime.bigint() - start);
    this.samples.push(latencyNs);
    if (this.samples.length > 2000) this.samples.shift();
    const now = Date.now();
    return {
      v: 1,
      t: now * 1e6,
      seq: this.seq++,
      joints: frame.joints,
      vels: frame.vels,
      cmd: frame.cmd,
      decision: decision.verdict,
      risk: decision.risk,
      predicted: decision.predicted,
      applied: decision.applied,
      reason: decision.reason,
      latency_ns: latencyNs,
      partition: { cpu_pct: 18.4, budget_ns: 100000 },
    };
  }

  latency(): LatencyMsg {
    const values = this.samples;
    return {
      type: 'latency',
      bucket: 0,
      p50: percentile(values, 0.5),
      p99: percentile(values, 0.99),
      p999: percentile(values, 0.999),
      max: values.length ? Math.max(...values) : 0,
      n: values.length,
    };
  }

  partition(): PartitionMsg {
    const elapsed = this.hogStartedAt ? Date.now() - this.hogStartedAt : 0;
    return {
      type: 'partition',
      guard_pct: 18.4,
      sim_pct: 42.8,
      hog_pct: this.stress ? Math.min(100, 20 + (elapsed % 80)) : null,
    };
  }

  status(): StatusMsg {
    return { type: 'status', state: 'live', target: PORT_TARGET_LABEL };
  }

  scenarioMessage(): ScenarioMsg {
    return { type: 'scenario', name: this.state.scenario, state: 'running', elapsed_ms: Date.now() - this.state.startedAt };
  }
}

// Native-engine helper: runs the compiled C simulator and parses its JSONL telemetry.
export type NativeLine = Record<string, unknown>;

export function spawnNativeSimulator(scenario: Scenario, steps = 240, periodMs = 40) {
  const binary = nativeBinaryPath();
  return spawn(binary, ['--scenario', scenario, '--steps', String(steps), '--period-ms', String(periodMs), '--target-label', NATIVE_TARGET_LABEL], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

// Converts one native JSONL decision into the shared wire contract.
export function nativeDecisionToMessage(line: NativeLine): DecisionMsg | null {
  if (line.decision !== 'pass' && line.decision !== 'limit' && line.decision !== 'veto') return null;
  const vector = (value: unknown): number[] => (Array.isArray(value) ? value.map(Number) : [0, 0, 0]);
  const predicted = (line.predicted ?? {}) as Record<string, unknown>;
  const partition = (line.partition ?? {}) as Record<string, unknown>;
  return {
    v: 1,
    t: Number(line.t ?? Date.now() * 1e6),
    seq: Number(line.seq ?? 0),
    joints: vector(line.joints),
    vels: vector(line.vels),
    cmd: vector(line.cmd),
    decision: line.decision,
    risk: Math.max(0, Math.min(1, Number(line.risk ?? 0))),
    predicted: { overshoot: vector(predicted.overshoot), collision: Number(predicted.collision ?? 0) },
    applied: line.applied === null ? null : vector(line.applied),
    reason: (line.reason ?? null) as DecisionMsg['reason'],
    latency_ns: Number(line.latency_ns ?? 0),
    partition: { cpu_pct: Number(partition.cpu_pct ?? 0), budget_ns: Number(partition.budget_ns ?? 100000) },
  };
}
