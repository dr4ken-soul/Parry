'use client';

import { useParryStream } from '@/lib/use-parry-stream';
import DecisionFeed from './DecisionFeed';
import GateBand from './GateBand';

export default function HeroStream() {
  const { state } = useParryStream();
  return (
    <section aria-label="Live Parry decision stream" className="panel overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,.3)]">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="meta-label">Command stream</span>
        <span className="data-text text-[11px] text-[var(--ink-muted)]">predict → decide</span>
      </div>
      <GateBand connection={state.connection} counts={state.counts} compact beating={state.decisions.length > 0 && state.decisions[0].decision !== 'pass'} />
      <DecisionFeed decisions={state.decisions.slice(0, 5)} compact emptyCopy="Connecting to the gate" />
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-[11px] text-[var(--ink-muted)]">
        <span className="font-[family-name:var(--font-mono)]">{state.connection === 'replay' ? `REPLAY · ${state.runDate ?? 'fixture run'}` : 'Target telemetry'}</span>
        <span>{state.counts.veto} veto</span>
      </div>
    </section>
  );
}
