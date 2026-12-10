import { REPLAY_DECISIONS, REPLAY_LATENCY, REPLAY_PARTITION, REPLAY_RUN_DATE } from '@/lib/replay';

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
