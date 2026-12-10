export type Control =
  | { action: 'scenario'; name: 'baseline_safe' | 'joint_limit' | 'collision' | 'cpu_stress' }
  | { action: 'stress'; on: boolean }
  | { action: 'stop' };

export class ControlValidationError extends Error {
  code: string;
}
export class ControlUnavailableError extends Error {
  code: 'control_unavailable';
}
export function validateControl(input: unknown): Control;
export function forwardControl(
  control: Control,
  options?: { host?: string; port?: number; timeoutMs?: number },
): Promise<void>;
