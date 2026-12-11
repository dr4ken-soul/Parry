'use client';

import { useEffect, useReducer, useRef } from 'react';
import { LatencyMsg, PartitionMsg, ScenarioMsg, StatusMsg, parseDecision } from './contracts';
import { initialStreamState, streamReducer } from './stream';

export type LiveTargetMode = {
  enabled: boolean;
  scenario: string;
  stress: boolean;
};

export function useParryStream(mode?: LiveTargetMode) {
  const [state, dispatch] = useReducer(streamReducer, initialStreamState);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    let source: EventSource | null = null;
    let closed = false;
    const open = () => {
      if (closed) return;
      const current = modeRef.current;
      const params = new URLSearchParams();
      if (current?.enabled) {
        params.set('live', '1');
        if (current.scenario) params.set('scenario', current.scenario);
        if (current.stress) params.set('stress', '1');
      }
      source = new EventSource(`/api/stream?${params.toString()}`);
      const parse = <T,>(event: MessageEvent): T => JSON.parse(event.data) as T;

      source.addEventListener('status', (event) => {
        const status = parse<StatusMsg>(event as MessageEvent);
        dispatch({ type: 'connection', connection: status.state === 'offline' ? 'offline' : status.state, runDate: status.run_date, targetLabel: status.target ?? null });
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
    };

    open();
    return () => {
      closed = true;
      source?.close();
    };
  }, [mode?.enabled, mode?.scenario, mode?.stress]);

  return { state, dispatch };
}
