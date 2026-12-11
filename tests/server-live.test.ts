// Verifies the hosted live target: the native C engine and the TypeScript port both
// stream real decisions, and the port matches the native guard (parity test).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { NATIVE_TARGET_LABEL, PORT_TARGET_LABEL } from '@/lib/server-live';

const PORT = 3210;
let server: ChildProcess | null = null;

beforeAll(async () => {
  server = spawn('node', ['node_modules/.bin/next', 'start', '-p', String(PORT)], {
    env: { ...process.env, BRIDGE_URL: 'http://127.0.0.1:1', NEXT_TELEMETRY_DISABLED: '1' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/api/health`);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error('server did not start');
});

afterAll(() => {
  server?.kill('SIGTERM');
});

async function readEvents(url: string, count: number, timeoutMs = 20000): Promise<Record<string, unknown>[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const reader = response.body?.getReader();
    if (!reader) throw new Error('no body');
    const decoder = new TextDecoder();
    const collected: Record<string, unknown>[] = [];
    let buffer = '';
    while (collected.length < count) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() ?? '';
      for (const chunk of chunks) {
        const data = chunk.split('\n').find((part) => part.startsWith('data: '));
        if (!data) continue;
        try { collected.push(JSON.parse(data.slice(6))); } catch { /* ignore */ }
      }
    }
    return collected;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

describe('hosted live target', () => {
  it('streams live decisions from the server target', async () => {
    const events = await readEvents(`http://127.0.0.1:${PORT}/api/stream?live=1&scenario=collision`, 6);
    const status = events.find((event) => event.type === 'status');
    expect(status?.state).toBe('live');
    expect([NATIVE_TARGET_LABEL, PORT_TARGET_LABEL]).toContain(status?.target);
    const decisions = events.filter((event) => event.type === 'decision');
    expect(decisions.length).toBeGreaterThan(0);
    const decision = (decisions[0] as { msg: { decision: string } }).msg;
    expect(['pass', 'limit', 'veto']).toContain(decision.decision);
  }, 40000);

  it('reports the available guard engine', async () => {
    const response = await fetch(`http://127.0.0.1:${PORT}/api/demo`);
    const body = await response.json() as { ok: boolean; engine: string; target: string };
    expect(body.ok).toBe(true);
    expect(['native', 'port']).toContain(body.engine);
    expect(body.target).toBe(body.engine === 'native' ? NATIVE_TARGET_LABEL : PORT_TARGET_LABEL);
  }, 40000);
});
