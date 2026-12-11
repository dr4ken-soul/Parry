// Proves the TypeScript guard port (lib/native-guard.ts) matches the native C guard
// byte-for-byte on verdicts, reasons, risk and applied commands, by running both over
// the same frames and comparing the JSONL the C simulator emits.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createSimulator, step, type Scenario } from '@/lib/native-guard';

const binary = 'qnx/build/host/parry_sim';
const scenarios: Scenario[] = ['baseline_safe', 'joint_limit', 'collision', 'cpu_stress'];

function nativeDecisions(scenario: Scenario, steps: number) {
  const output = execFileSync(binary, ['--scenario', scenario, '--steps', String(steps), '--period-ms', '0'], {
    encoding: 'utf8',
  });
  return output
    .split('\n')
    .filter((line) => line.trim().startsWith('{'))
    .map((line) => JSON.parse(line) as {
      seq: number;
      decision: string;
      reason: string | null;
      risk: number;
      applied: number[] | null;
    })
    // The simulator also prints latency/scenario JSON objects; keep only decisions.
    .filter((entry) => typeof entry.decision === 'string');
}

describe('TypeScript guard port matches the native C guard', () => {
  it('has the compiled native simulator available', () => {
    expect(existsSync(binary), 'run `make -C qnx all` before this test').toBe(true);
  });

  for (const scenario of scenarios) {
    it(`produces identical verdicts for ${scenario}`, () => {
      const steps = 60;
      const native = nativeDecisions(scenario, steps);
      expect(native.length).toBe(steps);
      const sim = createSimulator(scenario);
      for (let i = 0; i < steps; i += 1) {
        const { decision } = step(sim);
        const expected = native[i];
        expect(decision.verdict, `step ${i} verdict`).toBe(expected.decision);
        expect(decision.reason, `step ${i} reason`).toBe(expected.reason);
        expect(decision.risk, `step ${i} risk`).toBeCloseTo(expected.risk, 5);
        if (expected.applied === null) {
          expect(decision.applied, `step ${i} applied`).toBeNull();
        } else {
          expect(decision.applied, `step ${i} applied`).not.toBeNull();
          decision.applied!.forEach((value, index) => {
            expect(value, `step ${i} applied[${index}]`).toBeCloseTo(expected.applied![index], 6);
          });
        }
      }
    });
  }
});
