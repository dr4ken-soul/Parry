import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createBridge } from '../bridge/server.mjs';
import { FIXTURE_RUN_DATE, generateFixture } from '../fixtures/generate.mjs';
import { validateControl } from '../bridge/control.mjs';
import { filterDecisions, JsonlDecisionParser, parseDecision } from '../bridge/telemetry.mjs';
import type { DecisionMsg } from '../lib/contracts';

const validDecision: DecisionMsg = {
  v: 1,
  t: 1_000_000,
  seq: 1,
  joints: [0.1, 0.2, 0.3],
  vels: [0.01, 0.02, 0.03],
  cmd: [0.1, 0.2, 0.3],
  decision: 'pass',
  risk: 0.04,
  predicted: { overshoot: [0, 0, 0], collision: 0.01 },
  applied: null,
  reason: null,
  latency_ns: 42_000,
  partition: { cpu_pct: 12.5, budget_ns: 100_000 },
};

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('TCP port unavailable');
  const { port } = address;
  server.close();
  await once(server, 'close');
  return port;
}

async function readSseUntil(response: Response, done: (events: any[]) => boolean) {
  if (!response.body) throw new Error('SSE response has no body');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const events: any[] = [];
  const deadline = Date.now() + 2_000;
  try {
    while (Date.now() < deadline) {
      const remaining = deadline - Date.now();
      const chunk = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('SSE read timed out')), remaining)),
      ]);
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';
      for (const frame of frames) {
        const data = frame.split('\n').filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('\n');
        if (data) events.push(JSON.parse(data));
      }
      if (done(events)) return events;
    }
    throw new Error(`Expected SSE events were not received: ${JSON.stringify(events)}`);
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

describe('JSONL telemetry parsing', () => {
  it('drops and counts malformed JSON and schema-invalid decisions across chunks', () => {
    const parser = new JsonlDecisionParser();
    const line = JSON.stringify(validDecision);
    const splitAt = 20;

    expect(parser.push(line.slice(0, splitAt))).toEqual([]);
    expect(parser.push(`${line.slice(splitAt)}\nnot-json\n${JSON.stringify({ ...validDecision, risk: 2 })}\n`)).toEqual([
      validDecision,
    ]);
    expect(parser.acceptedLines).toBe(1);
    expect(parser.malformedLines).toBe(2);
  });
});

describe('control validation', () => {
  it('accepts named scenarios, boolean stress controls, and stop', () => {
    expect(validateControl({ action: 'scenario', name: 'baseline_safe' })).toEqual({
      action: 'scenario', name: 'baseline_safe',
    });
    expect(validateControl({ action: 'stress', on: true })).toEqual({ action: 'stress', on: true });
    expect(validateControl({ action: 'stop' })).toEqual({ action: 'stop' });
    expect(() => validateControl({ action: 'unknown' })).toThrowError(expect.objectContaining({ code: 'unknown_action' }));
    expect(() => validateControl({ action: 'scenario', name: 'rm -rf /' })).toThrowError(
      expect.objectContaining({ code: 'invalid_scenario' }),
    );
    expect(() => validateControl({ action: 'stress', on: 'yes' })).toThrowError(
      expect.objectContaining({ code: 'invalid_stress' }),
    );
  });
});

describe('deterministic REPLAY fixture', () => {
  it('contains labelled fixture-only pass, limit and veto decisions with a run date', () => {
    const fixture = generateFixture();
    expect(generateFixture()).toBe(fixture);
    const [header, ...rows] = fixture.trim().split('\n').map((line) => JSON.parse(line));

    expect(header).toMatchObject({ type: 'replay', source: 'REPLAY', fixture_only: true, run_date: FIXTURE_RUN_DATE });
    const decisions = rows.map((row) => {
      expect(row).toMatchObject({ source: 'REPLAY', fixture_only: true, run_date: FIXTURE_RUN_DATE });
      return parseDecision(row);
    });
    expect(new Set(decisions.map((decision) => decision.decision))).toEqual(new Set(['pass', 'limit', 'veto']));
    expect(readFileSync(new URL('../fixtures/sample-run.jsonl', import.meta.url), 'utf8')).toBe(fixture);
  });
});

describe('localhost HTTP bridge', () => {
  it('serves only explicitly labelled REPLAY data with its run date when telemetry is absent', async () => {
    const bridge = createBridge({
      host: '127.0.0.1',
      port: 0,
      telemetryPort: await unusedPort(),
      retryDelayMs: 20,
      replayIntervalMs: 5,
      logger: null,
    });
    try {
      await bridge.start();
      const response = await fetch(`${bridge.url}/stream`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/event-stream');
      const events = await readSseUntil(response, (items) =>
        items.some((item) => item.type === 'status' && item.state === 'replay') &&
        items.filter((item) => item.type === 'decision').length >= 3,
      );
      const status = events.find((item) => item.type === 'status' && item.state === 'replay');
      expect(status).toMatchObject({ source: 'REPLAY', fixture_only: true, run_date: FIXTURE_RUN_DATE });
      const replayDecisions = events.filter((item) => item.type === 'decision');
      for (const event of replayDecisions) {
        expect(event).toMatchObject({ source: 'REPLAY', fixture_only: true, run_date: FIXTURE_RUN_DATE });
        expect(event.source).not.toBe('LIVE');
      }
      expect(new Set(replayDecisions.map((event) => event.msg.decision))).toEqual(new Set(['pass', 'limit', 'veto']));

      const health = await (await fetch(`${bridge.url}/health`)).json();
      expect(health).toMatchObject({
        mode: 'REPLAY', state: 'replay', target: 'offline', targetConnected: false, run_date: FIXTURE_RUN_DATE,
      });
    } finally {
      await bridge.stop();
    }
  });

  it('relays valid live TCP JSONL while dropping malformed lines', async () => {
    const sockets = new Set<any>();
    const telemetryTarget = createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });
    telemetryTarget.listen(0, '127.0.0.1');
    await once(telemetryTarget, 'listening');
    const address = telemetryTarget.address();
    if (!address || typeof address === 'string') throw new Error('Telemetry target did not bind');
    const bridge = createBridge({
      host: '127.0.0.1', port: 0, telemetryPort: address.port, retryDelayMs: 1_000, logger: null,
    });
    try {
      await bridge.start();
      const response = await fetch(`${bridge.url}/stream`);
      await expect.poll(() => sockets.size).toBe(1);
      const line = JSON.stringify({ ...validDecision, seq: 7 });
      for (const socket of sockets) {
        socket.write('not-json\n');
        socket.write(line.slice(0, 11));
        socket.write(`${line.slice(11)}\n${JSON.stringify({ ...validDecision, risk: 9 })}\n`);
      }
      const events = await readSseUntil(response, (items) =>
        items.some((item) => item.type === 'decision' && item.msg.seq === 7),
      );
      const live = events.find((item) => item.type === 'decision' && item.msg.seq === 7);
      expect(live).toMatchObject({ source: 'LIVE', fixture_only: false });
      expect(live).not.toHaveProperty('run_date');
      const health = await (await fetch(`${bridge.url}/health`)).json();
      expect(health).toMatchObject({
        mode: 'LIVE', state: 'live', target: 'live', targetConnected: true,
        accepted_lines: 1, malformed_lines: 2, dropped_lines: 2,
      });
    } finally {
      await bridge.stop();
      for (const socket of sockets) socket.destroy();
      telemetryTarget.close();
      await once(telemetryTarget, 'close');
    }
  });

  it('validates control requests and forwards normalized JSONL to TCP control', async () => {
    const received: any[] = [];
    const controlTarget = createServer((socket) => {
      let buffer = '';
      socket.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) if (line) received.push(JSON.parse(line));
      });
    });
    controlTarget.listen(0, '127.0.0.1');
    await once(controlTarget, 'listening');
    const address = controlTarget.address();
    if (!address || typeof address === 'string') throw new Error('Control target did not bind');
    const bridge = createBridge({
      host: '127.0.0.1', port: 0, controlPort: address.port, autoConnect: false, logger: null,
    });
    try {
      await bridge.start();
      const invalid = await fetch(`${bridge.url}/control`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'unknown' }),
      });
      expect(invalid.status).toBe(400);
      expect(await invalid.json()).toMatchObject({ error: 'unknown_action' });

      const accepted = await fetch(`${bridge.url}/control`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'scenario', name: 'baseline_safe', ignored: true }),
      });
      expect(accepted.status).toBe(202);
      await expect.poll(() => received).toEqual([{ action: 'scenario', name: 'baseline_safe' }]);
    } finally {
      await bridge.stop();
      controlTarget.close();
      await once(controlTarget, 'close');
    }
  });
});

describe('decision filtering', () => {
  it('filters by verdict without changing the source decisions', () => {
    const decisions: DecisionMsg[] = [
      validDecision,
      { ...validDecision, seq: 2, decision: 'limit', applied: [0.1, 0.2, 0.25], reason: 'joint_limit' },
      { ...validDecision, seq: 3, decision: 'veto', reason: 'collision' },
    ];

    expect(filterDecisions(decisions, 'limit').map((item) => item.seq)).toEqual([2]);
    expect(filterDecisions(decisions, null)).toHaveLength(3);
    expect(decisions.map((item) => item.seq)).toEqual([1, 2, 3]);
    expect(() => filterDecisions(decisions, 'maybe' as unknown as DecisionMsg['decision'])).toThrow('verdict');
  });
});
