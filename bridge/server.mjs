import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ControlUnavailableError, ControlValidationError, forwardControl, validateControl } from './control.mjs';
import { JsonlDecisionParser, parseDecision } from './telemetry.mjs';

const DEFAULT_FIXTURE = fileURLToPath(new URL('../fixtures/sample-run.jsonl', import.meta.url));

function percentile(samples, quantile) {
  if (!samples.length) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const rank = Math.max(1, Math.min(sorted.length, Math.ceil(quantile * sorted.length)));
  return sorted[rank - 1];
}

function latencyEvent(samples, bucket, replayMeta = null) {
  return {
    type: 'latency',
    bucket,
    p50: percentile(samples, 0.5),
    p99: percentile(samples, 0.99),
    p999: percentile(samples, 0.999),
    max: samples.length ? Math.max(...samples) : 0,
    n: samples.length,
    ...replayMeta,
  };
}

function loadFixture(path) {
  const rows = readFileSync(path, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  const [header, ...decisions] = rows;
  if (!header || header.type !== 'replay' || header.source !== 'REPLAY' || header.fixture_only !== true ||
      typeof header.run_date !== 'string' || !header.run_date) {
    throw new Error('Replay fixture must have a labelled replay header with run_date');
  }
  if (!decisions.length) throw new Error('Replay fixture contains no decisions');
  return {
    header,
    decisions: decisions.map((raw) => {
      if (raw.source !== 'REPLAY' || raw.fixture_only !== true || raw.run_date !== header.run_date) {
        throw new Error(`Replay decision ${raw.seq ?? 'unknown'} is not explicitly labelled REPLAY`);
      }
      return parseDecision(raw);
    }),
  };
}

function jsonResponse(response, status, payload) {
  const body = `${JSON.stringify(payload)}\n`;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

class ParryBridge {
  constructor(options = {}) {
    this.host = options.host ?? '127.0.0.1';
    this.port = options.port ?? 8787;
    this.telemetryHost = options.telemetryHost ?? '127.0.0.1';
    this.telemetryPort = options.telemetryPort ?? 9700;
    this.controlHost = options.controlHost ?? '127.0.0.1';
    this.controlPort = options.controlPort ?? 9701;
    this.retryDelayMs = options.retryDelayMs ?? 1_000;
    this.replayIntervalMs = options.replayIntervalMs ?? 500;
    this.autoConnect = options.autoConnect !== false;
    this.logger = options.logger === undefined ? console : options.logger;
    this.controlForwarder = options.controlForwarder ?? ((control) => forwardControl(control, {
      host: this.controlHost, port: this.controlPort, timeoutMs: options.controlTimeoutMs ?? 2_000,
    }));
    this.fixture = loadFixture(options.fixturePath ?? DEFAULT_FIXTURE);
    this.parser = new JsonlDecisionParser();
    this.clients = new Set();
    this.server = createServer((request, response) => this.#handleRequest(request, response));
    this.socket = null;
    this.retryTimer = null;
    this.running = false;
    this.target = 'offline';
    this.targetConnected = false;
    this.state = this.autoConnect ? 'connecting' : 'offline';
    this.mode = 'OFFLINE';
    this.runDate = null;
    this.lastTargetError = null;
    this.retryCount = 0;
    this.liveLatencies = [];
    this.targetLabel = options.targetLabel ?? process.env.BRIDGE_TARGET_LABEL ?? null;
  }

  get url() {
    const address = this.server.address();
    if (!address || typeof address === 'string') throw new Error('Bridge HTTP server is not listening');
    return `http://${this.host}:${address.port}`;
  }

  async start() {
    if (this.running) return;
    this.running = true;
    await new Promise((resolveListen, reject) => {
      const onError = (error) => reject(error);
      this.server.once('error', onError);
      this.server.listen(this.port, this.host, () => {
        this.server.off('error', onError);
        resolveListen();
      });
    });
    this.#log('info', `Parry bridge listening at ${this.url}`);
    if (this.autoConnect) this.#connectTelemetry();
  }

  async stop() {
    this.running = false;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    if (this.socket) this.socket.destroy();
    this.socket = null;
    for (const client of this.clients) {
      if (client.replayTimer) clearInterval(client.replayTimer);
      client.response.end();
    }
    this.clients.clear();
    if (!this.server.listening) return;
    await new Promise((resolveClose) => this.server.close(resolveClose));
  }

  #connectTelemetry() {
    if (!this.running || this.socket) return;
    // Reconnect attempts do not change the actual target link state.
    this.target = 'offline';
    const socket = createConnection({ host: this.telemetryHost, port: this.telemetryPort });
    this.socket = socket;
    socket.setNoDelay(true);
    socket.setEncoding('utf8');
    socket.on('connect', () => {
      if (socket !== this.socket) return;
      this.target = 'live';
      this.targetConnected = true;
      this.mode = 'LIVE';
      this.state = 'live';
      this.runDate = null;
      this.lastTargetError = null;
      this.retryCount = 0;
      for (const client of this.clients) this.#stopReplayClient(client);
      this.#broadcast({ type: 'status', state: 'live', source: 'LIVE', fixture_only: false, ...(this.targetLabel ? { target: this.targetLabel } : {}) });
      this.#log('info', `Telemetry connected on ${this.telemetryHost}:${this.telemetryPort}`);
    });
    socket.on('data', (chunk) => {
      if (socket !== this.socket) return;
      // The stream includes a status line carrying the target label; the JSONL
      // decision parser intentionally ignores non-decision lines, so read it here.
      if (typeof chunk === 'string') {
        const match = chunk.match(/"type"\s*:\s*"status"[^}\n]*?"target"\s*:\s*"([^"]+)"/);
        if (match) this.targetLabel = match[1];
      }
      for (const decision of this.parser.push(chunk)) {
        if (decision && decision.type === 'status' && typeof decision.target === 'string') {
          this.targetLabel = decision.target;
          continue;
        }
        this.#emitLiveDecision(decision);
      }
    });
    socket.on('error', (error) => {
      this.lastTargetError = error.message;
      this.#log('warn', `Telemetry connection failed: ${error.message}`);
    });
    socket.on('close', () => {
      if (socket !== this.socket) return;
      this.socket = null;
      for (const decision of this.parser.end()) this.#emitLiveDecision(decision);
      this.target = 'offline';
      this.targetConnected = false;
      if (!this.running) return;
      this.state = 'offline';
      this.mode = 'OFFLINE';
      this.#broadcast({ type: 'status', state: 'offline' });
      this.#enterReplay();
      this.retryCount += 1;
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        this.#connectTelemetry();
      }, this.retryDelayMs);
      this.retryTimer.unref();
    });
  }

  #enterReplay() {
    this.mode = 'REPLAY';
    this.state = 'replay';
    this.runDate = this.fixture.header.run_date;
    this.#broadcast(this.#replayStatus());
    for (const client of this.clients) this.#startReplayClient(client);
  }

  #replayStatus() {
    return {
      type: 'status',
      state: 'replay',
      source: 'REPLAY',
      fixture_only: true,
      run_date: this.fixture.header.run_date,
    };
  }

  #emitLiveDecision(decision) {
    this.liveLatencies.push(decision.latency_ns);
    const meta = { source: 'LIVE', fixture_only: false };
    this.#broadcast({ type: 'decision', msg: decision, ...meta });
    this.#broadcast(latencyEvent(this.liveLatencies, decision.seq, meta));
  }

  #startReplayClient(client) {
    this.#stopReplayClient(client);
    client.replaySamples = [];
    const tick = () => {
      if (this.mode !== 'REPLAY' || client.response.destroyed) return;
      const decision = this.fixture.decisions[client.replayIndex];
      client.replayIndex = (client.replayIndex + 1) % this.fixture.decisions.length;
      client.replaySamples.push(decision.latency_ns);
      const meta = { source: 'REPLAY', fixture_only: true, run_date: this.fixture.header.run_date };
      this.#writeEvent(client.response, { type: 'decision', msg: decision, ...meta });
      this.#writeEvent(client.response, latencyEvent(client.replaySamples, decision.seq, meta));
    };
    tick();
    client.replayTimer = setInterval(tick, this.replayIntervalMs);
    client.replayTimer.unref();
  }

  #stopReplayClient(client) {
    if (client.replayTimer) clearInterval(client.replayTimer);
    client.replayTimer = null;
  }

  #handleRequest(request, response) {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (request.method === 'GET' && url.pathname === '/stream') {
      this.#handleStream(request, response);
      return;
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      jsonResponse(response, 200, this.#health());
      return;
    }
    if (request.method === 'POST' && url.pathname === '/control') {
      this.#handleControl(request, response);
      return;
    }
    if (['/stream', '/health', '/control'].includes(url.pathname)) {
      jsonResponse(response, 405, { error: 'method_not_allowed' });
      return;
    }
    jsonResponse(response, 404, { error: 'not_found' });
  }

  #handleStream(request, response) {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'X-Parry-Mode': this.mode,
      ...(this.mode === 'REPLAY' ? { 'X-Parry-Replay-Run-Date': this.fixture.header.run_date } : {}),
    });
    response.write('retry: 1000\n\n');
    const client = { response, replayTimer: null, replayIndex: 0, replaySamples: [] };
    this.clients.add(client);
    request.on('close', () => {
      this.#stopReplayClient(client);
      this.clients.delete(client);
    });
    this.#writeEvent(response, this.state === 'replay' ? this.#replayStatus() : {
      type: 'status', state: this.state,
      ...(this.state === 'live' && this.targetLabel ? { target: this.targetLabel } : {}),
    });
    if (this.mode === 'REPLAY') this.#startReplayClient(client);
  }

  #health() {
    return {
      mode: this.mode,
      state: this.state,
      target: this.target,
      targetConnected: this.targetConnected,
      ...(this.targetLabel ? { target_label: this.targetLabel } : {}),
      ...(this.mode === 'REPLAY' ? {
        source: 'REPLAY', fixture_only: true, run_date: this.fixture.header.run_date,
      } : {}),
      accepted_lines: this.parser.acceptedLines,
      malformed_lines: this.parser.malformedLines,
      dropped_lines: this.parser.malformedLines,
      retries: this.retryCount,
      last_target_error: this.lastTargetError,
    };
  }

  async #handleControl(request, response) {
    try {
      const body = await this.#readJson(request);
      const control = validateControl(body);
      if (!this.controlForwarder) {
        jsonResponse(response, 503, { error: 'control_unavailable', mode: this.mode });
        return;
      }
      await this.controlForwarder(control);
      jsonResponse(response, 202, { accepted: true });
    } catch (error) {
      if (error instanceof ControlValidationError) {
        jsonResponse(response, 400, { error: error.code, message: error.message });
      } else if (error instanceof ControlUnavailableError) {
        jsonResponse(response, 503, { error: error.code, message: error.message, mode: this.mode });
      } else {
        jsonResponse(response, 400, { error: 'invalid_json', message: 'Request body must be valid JSON' });
      }
    }
  }

  async #readJson(request) {
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 16_384) throw new ControlValidationError('payload_too_large', 'Control body exceeds 16 KiB');
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }

  #broadcast(payload) {
    for (const client of this.clients) this.#writeEvent(client.response, payload);
  }

  #writeEvent(response, payload) {
    if (response.destroyed || response.writableEnded) return;
    response.write(`event: ${payload.type}\ndata: ${JSON.stringify(payload)}\n\n`);
  }

  #log(level, message) {
    if (this.logger && typeof this.logger[level] === 'function') this.logger[level](message);
  }
}

export function createBridge(options) {
  return new ParryBridge(options);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.PARRY_BRIDGE_PORT ?? process.env.BRIDGE_PORT ?? 8787);
  if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error('Invalid PARRY_BRIDGE_PORT or BRIDGE_PORT');
  const bridge = createBridge({
    host: process.env.BRIDGE_HOST ?? '127.0.0.1',
    port,
    telemetryHost: process.env.QNX_TARGET_HOST ?? '127.0.0.1',
    telemetryPort: Number(process.env.QNX_TELEMETRY_PORT ?? 9700),
    controlHost: process.env.QNX_TARGET_HOST ?? '127.0.0.1',
    controlPort: Number(process.env.QNX_CONTROL_PORT ?? 9701),
  });
  await bridge.start();
  const shutdown = async () => {
    await bridge.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
