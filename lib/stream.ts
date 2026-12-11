import { DecisionMsg, LatencyMsg, PartitionMsg, ScenarioMsg, Verdict, summariseDecisions } from './contracts';

export type ConnectionState = 'connecting' | 'live' | 'replay' | 'offline' | 'reconnecting';
export type DecisionFilter = 'all' | Verdict;

export type StreamState = {
  connection: ConnectionState;
  decisions: DecisionMsg[];
  counts: ReturnType<typeof summariseDecisions>;
  filter: DecisionFilter;
  runDate?: string;
  targetLabel?: string | null;
  latency: LatencyMsg | null;
  partitions: PartitionMsg | null;
  scenario: ScenarioMsg | null;
};

export const initialStreamState: StreamState = {
  connection: 'connecting',
  decisions: [],
  counts: { total: 0, pass: 0, limit: 0, veto: 0, latestSeq: 0 },
  filter: 'all',
  latency: null,
  partitions: null,
  scenario: null,
};

export type StreamAction =
  | { type: 'decision'; decision: DecisionMsg }
  | { type: 'connection'; connection: ConnectionState; runDate?: string; targetLabel?: string | null }
  | { type: 'filter'; filter: DecisionFilter }
  | { type: 'latency'; latency: LatencyMsg }
  | { type: 'partitions'; partitions: PartitionMsg }
  | { type: 'scenario'; scenario: ScenarioMsg }
  | { type: 'reset' };

export function streamReducer(state: StreamState, action: StreamAction): StreamState {
  switch (action.type) {
    case 'decision': {
      if (action.decision.seq <= state.counts.latestSeq) return state;
      const decisions = [action.decision, ...state.decisions].slice(0, 2000);
      return { ...state, decisions, counts: summariseDecisions(decisions) };
    }
    case 'connection':
      return { ...state, connection: action.connection, runDate: action.runDate ?? state.runDate, targetLabel: action.targetLabel ?? state.targetLabel };
    case 'filter':
      return { ...state, filter: action.filter };
    case 'latency':
      return { ...state, latency: action.latency };
    case 'partitions':
      return { ...state, partitions: action.partitions };
    case 'scenario':
      return { ...state, scenario: action.scenario };
    case 'reset':
      return initialStreamState;
  }
}

export function visibleDecisions(state: StreamState): DecisionMsg[] {
  return state.filter === 'all' ? state.decisions : state.decisions.filter((item) => item.decision === state.filter);
}
