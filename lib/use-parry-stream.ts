'use client';

import { useEffect, useReducer } from 'react';
import { LatencyMsg, PartitionMsg, ScenarioMsg, StatusMsg, parseDecision } from './contracts';
import { initialStreamState, streamReducer } from './stream';

export function useParryStream() {
  const [state, dispatch] = useReducer(streamReducer, initialStreamState);

  useEffect(() => {
    const source = new EventSource('/api/stream');
    const parse = <T,>(event: MessageEvent): T => JSON.parse(event.data) as T;

    source.addEventListener('status', (event) => {
      const status = parse<StatusMsg>(event as MessageEvent);
      dispatch({ type: 'connection', connection: status.state === 'offline' ? 'offline' : status.state, runDate: status.run_date });
    });
    source.addEventListener('decision', (event) => {
      try {
        const payload = parse<{ msg: unknown }>(event as MessageEvent);
        dispatch({ type: 'decision', decision: parseDecision(payload.msg) });
      } catch {
        // The bridge counts malformed lines; the console ignores them safely.
      }
    });
    source.addEventListener('latency', (event) => dispatch({ type: 'latency', latency: parse<LatencyMsg>(event as MessageEvent) }));
    source.addEventListener('partition', (event) => dispatch({ type: 'partitions', partitions: parse<PartitionMsg>(event as MessageEvent) }));
    source.addEventListener('scenario', (event) => dispatch({ type: 'scenario', scenario: parse<ScenarioMsg>(event as MessageEvent) }));
    source.onerror = () => dispatch({ type: 'connection', connection: 'reconnecting' });
    return () => source.close();
  }, []);

  return { state, dispatch };
}
