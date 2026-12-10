import type { Control } from './control.mjs';

export interface BridgeOptions {
  host?: string;
  port?: number;
  telemetryHost?: string;
  telemetryPort?: number;
  controlHost?: string;
  controlPort?: number;
  controlTimeoutMs?: number;
  retryDelayMs?: number;
  replayIntervalMs?: number;
  autoConnect?: boolean;
  fixturePath?: string;
  logger?: Pick<Console, 'info' | 'warn'> | null;
  controlForwarder?: (control: Control) => Promise<void>;
}
export interface Bridge {
  readonly url: string;
  start(): Promise<void>;
  stop(): Promise<void>;
}
export function createBridge(options?: BridgeOptions): Bridge;
