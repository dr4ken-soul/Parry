import { createConnection } from 'node:net';

const SCENARIOS = new Set(['baseline_safe', 'joint_limit', 'collision', 'cpu_stress']);

export class ControlValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ControlValidationError';
    this.code = code;
  }
}

export function validateControl(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ControlValidationError('invalid_control', 'Control body must be a JSON object');
  }
  if (input.action === 'scenario') {
    if (typeof input.name !== 'string' || !SCENARIOS.has(input.name)) {
      throw new ControlValidationError(
        'invalid_scenario',
        `Scenario name must be one of: ${[...SCENARIOS].join(', ')}`,
      );
    }
    return { action: 'scenario', name: input.name };
  }
  if (input.action === 'stress') {
    if (typeof input.on !== 'boolean') {
      throw new ControlValidationError('invalid_stress', 'Stress control requires a boolean on field');
    }
    return { action: 'stress', on: input.on };
  }
  if (input.action === 'stop') return { action: 'stop' };
  throw new ControlValidationError('unknown_action', 'Control action must be scenario, stress, or stop');
}

export class ControlUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ControlUnavailableError';
    this.code = 'control_unavailable';
  }
}

/** Write one validated command, then close; command state is observed over telemetry. */
export function forwardControl(control, { host = '127.0.0.1', port = 9701, timeoutMs = 2_000 } = {}) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host, port });
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      reject(new ControlUnavailableError(`Control target unavailable: ${error.message}`));
    };
    const timer = setTimeout(() => fail(new Error('connection timed out')), timeoutMs);
    socket.once('error', fail);
    socket.once('connect', () => {
      socket.end(`${JSON.stringify(control)}\n`, () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      });
    });
  });
}
