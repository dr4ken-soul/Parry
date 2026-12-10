import type { DecisionMsg, Verdict } from '../lib/contracts.js';

export function parseDecision(input: unknown): DecisionMsg;
export function filterDecisions<T extends { decision: Verdict }>(decisions: readonly T[], verdict: Verdict | null): T[];
export class JsonlDecisionParser {
  acceptedLines: number;
  malformedLines: number;
  errors: string[];
  push(chunk: string): DecisionMsg[];
  end(): DecisionMsg[];
}
