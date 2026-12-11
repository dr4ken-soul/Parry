import { REPLAY_DECISIONS, REPLAY_LATENCY, REPLAY_PARTITION, REPLAY_RUN_DATE } from '@/lib/replay';
import {
  NATIVE_TARGET_LABEL,
  PORT_TARGET_LABEL,
  ServerLiveTarget,
  isScenario,
  nativeBinaryAvailable,
  nativeDecisionToMessage,
  nativeEngineUsable,
  spawnNativeSimulator,
} from '@/lib/server-live';
import type { Scenario } from '@/lib/native-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const headers = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

const encode = (type: string, data: unknown) => new TextEncoder().encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const liveMode = url.searchParams.get('live') === '1';
  const scenarioParam = url.searchParams.get('scenario');
  const stressParam = url.searchParams.get('stress') === '1';
  const scenario: Scenario = isScenario(scenarioParam) ? scenarioParam : 'baseline_safe';

  // Server live mode: a real Parry guard runs on this server so any visitor can drive
  // scenarios without a local QNX target. The native C guard is used when this platform
  // can execute it; otherwise the parity-proven TypeScript port runs instead.
  if (liveMode) {
    const useNative = await nativeEngineUsable();
    return useNative ? nativeLiveStream(request, scenario, stressParam) : portLiveStream(request, scenario, stressParam);
  }

  const bridge = process.env.BRIDGE_URL || 'http://127.0.0.1:8787';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1200);
  const onAbort = () => controller.abort();
  request.signal.addEventListener('abort', onAbort, { once: true });
  try {
    const upstream = await fetch(`${bridge}/stream`, {
      headers: { accept: 'text/event-stream' },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (upstream.ok && upstream.body) {
      return new Response(upstream.body, { headers });
    }
  } catch {
    // A public deployment has no localhost target. Use the explicitly labelled fixture.
  } finally {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', onAbort);
  }

  let heartbeat: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      streamController.enqueue(encode('status', { type: 'status', state: 'replay', run_date: REPLAY_RUN_DATE }));
      REPLAY_DECISIONS.forEach((msg, index) => {
        setTimeout(() => {
          try { streamController.enqueue(encode('decision', { type: 'decision', msg })); } catch { /* closed */ }
        }, index * 350);
      });
      setTimeout(() => {
        try {
          streamController.enqueue(encode('latency', REPLAY_LATENCY));
          streamController.enqueue(encode('partition', REPLAY_PARTITION));
        } catch { /* closed */ }
      }, REPLAY_DECISIONS.length * 350);
      heartbeat = setInterval(() => {
        try { streamController.enqueue(new TextEncoder().encode(': heartbeat\n\n')); } catch { /* closed */ }
      }, 15000);
      request.signal.addEventListener('abort', () => {
        if (heartbeat) clearInterval(heartbeat);
        try { streamController.close(); } catch { /* already closed */ }
      }, { once: true });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
    },
  });
  return new Response(stream, { headers });
}

// Runs the compiled native C guard and forwards its JSONL telemetry.
function nativeLiveStream(request: Request, scenario: Scenario, stress: boolean) {
  const sim = spawnNativeSimulator(scenario, 240, 40);
  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      streamController.enqueue(encode('status', { type: 'status', state: 'live', target: NATIVE_TARGET_LABEL }));
      streamController.enqueue(encode('scenario', { type: 'scenario', name: scenario, state: 'running', elapsed_ms: 0 }));
      let buffer = '';
      sim.stdout.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8');
        let newline = buffer.indexOf('\n');
        while (newline >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          newline = buffer.indexOf('\n');
          if (!line.startsWith('{')) continue;
          try {
            const parsed = JSON.parse(line) as Record<string, unknown>;
            // Native decision objects have no "type" field; the bridge adds that later.
            if (parsed.decision !== undefined) {
              const message = nativeDecisionToMessage(parsed);
              if (message) streamController.enqueue(encode('decision', { type: 'decision', msg: message }));
            } else if (parsed.type === 'latency') {
              streamController.enqueue(encode('latency', parsed));
            }
          } catch {
            // Ignore non-JSON output.
          }
        }
      });
      sim.on('error', () => {
        try { streamController.close(); } catch { /* already closed */ }
      });
      sim.on('close', () => {
        try { streamController.enqueue(encode('scenario', { type: 'scenario', name: scenario, state: 'done', elapsed_ms: 0 })); } catch { /* closed */ }
        try { streamController.close(); } catch { /* already closed */ }
      });
      request.signal.addEventListener('abort', () => {
        try { sim.kill('SIGTERM'); } catch { /* already gone */ }
      }, { once: true });
    },
    cancel() {
      try { sim.kill('SIGTERM'); } catch { /* already gone */ }
    },
  });
  return new Response(stream, { headers: { ...headers, 'X-Parry-Target': NATIVE_TARGET_LABEL } });
}

// Fallback engine: the TypeScript port proven identical to the native C guard.
function portLiveStream(request: Request, scenario: Scenario, stress: boolean) {
  const target = new ServerLiveTarget();
  target.setScenario(scenario);
  target.setStress(stress);
  let timer: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(streamController) {
      streamController.enqueue(encode('status', { type: 'status', state: 'live', target: PORT_TARGET_LABEL }));
      streamController.enqueue(encode('scenario', { type: 'scenario', name: target.scenario, state: 'running', elapsed_ms: 0 }));
      let tick = 0;
      timer = setInterval(() => {
        try {
          streamController.enqueue(encode('decision', { type: 'decision', msg: target.nextDecision() }));
          if (tick % 10 === 0) {
            streamController.enqueue(encode('latency', target.latency()));
            streamController.enqueue(encode('partition', target.partition()));
            streamController.enqueue(encode('scenario', { type: 'scenario', name: target.scenario, state: 'running', elapsed_ms: Date.now() - target.scenarioMessage().elapsed_ms }));
          }
          tick += 1;
        } catch {
          // stream closed
        }
      }, 120);
      request.signal.addEventListener('abort', () => {
        if (timer) clearInterval(timer);
        try { streamController.close(); } catch { /* already closed */ }
      }, { once: true });
    },
    cancel() {
      if (timer) clearInterval(timer);
    },
  });
  return new Response(stream, { headers: { ...headers, 'X-Parry-Target': PORT_TARGET_LABEL } });
}
