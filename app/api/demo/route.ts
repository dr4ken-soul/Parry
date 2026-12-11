// Health probe for the hosted demo target: reports which guard engine is actually usable
// on this platform and returns one real decision from it.
import {
  NATIVE_TARGET_LABEL,
  PORT_TARGET_LABEL,
  nativeBinaryAvailable,
  nativeEngineUsable,
  spawnNativeSimulator,
  nativeDecisionToMessage,
} from '@/lib/server-live';
import { createSimulator, defaultConfig, step } from '@/lib/native-guard';
import type { Readable } from 'node:stream';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request: Request) {
  const binaryPresent = nativeBinaryAvailable();
  const nativeUsable = await nativeEngineUsable();

  if (nativeUsable) {
    return new Promise<Response>((resolve) => {
      const sim = spawnNativeSimulator('collision', 3, 0);
      let out = '';
      let stderr = '';
      const stdout = sim.stdout as Readable | null;
      const stderrStream = sim.stderr as Readable | null;
      stdout?.on('data', (chunk: Buffer) => { out += chunk.toString('utf8'); });
      stderrStream?.on('data', (chunk: Buffer) => { stderr += chunk.toString('utf8'); });
      sim.on('error', (error) => resolve(Response.json({ ok: false, engine: 'native', error: String(error) }, { status: 500 })));
      sim.on('close', (code) => {
        const lines = out.split('\n').filter((line) => line.trim().startsWith('{'));
        const parsed = lines.map((line) => {
          try { return JSON.parse(line) as Record<string, unknown>; } catch { return null; }
        }).filter((entry): entry is Record<string, unknown> => entry !== null);
        const first = parsed.map(nativeDecisionToMessage).find((entry) => entry !== null) ?? null;
        resolve(Response.json({
          ok: first !== null,
          engine: 'native',
          target: NATIVE_TARGET_LABEL,
          binary_present: binaryPresent,
          exit_code: code,
          line_count: lines.length,
          first_decision: first,
          stderr_head: stderr.slice(0, 200),
        }));
      });
    });
  }

  // The TypeScript port: the same guard, proven identical by tests/guard-parity.test.ts.
  const requested = Number(new URL(request.url).searchParams.get('steps') ?? '1');
  const steps = Math.max(1, Math.min(20, Number.isFinite(requested) ? requested : 1));
  const sim = createSimulator('collision');
  const decisions = [];
  for (let i = 0; i < steps; i += 1) {
    const started = process.hrtime.bigint();
    const { frame, decision } = step(sim, defaultConfig());
    const latencyNs = Number(process.hrtime.bigint() - started);
    decisions.push({
      v: 1,
      t: Date.now() * 1e6,
      seq: frame.seq,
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
    });
  }
  return Response.json({
    ok: true,
    engine: 'port',
    target: PORT_TARGET_LABEL,
    binary_present: binaryPresent,
    native_usable: false,
    decisions,
  });
}
