'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DecisionMsg } from '@/lib/contracts';
import { useParryStream } from '@/lib/use-parry-stream';
import { visibleDecisions } from '@/lib/stream';
import DecisionFeed from '@/components/stream/DecisionFeed';
import GateBand from '@/components/stream/GateBand';
import EvidenceDrawer from './EvidenceDrawer';
import LatencyHistogram from './LatencyHistogram';
import PartitionPanel from './PartitionPanel';
import ScenarioRunner from './ScenarioRunner';
import StatusStrip from './StatusStrip';

export default function ConsoleApp() {
  const [liveMode, setLiveMode] = useState(false);
  const [scenario, setScenario] = useState('baseline_safe');
  const [stressOn, setStressOn] = useState(false);
  const { state, dispatch } = useParryStream({ enabled: liveMode, scenario, stress: stressOn });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [beating, setBeating] = useState(false);
  const lastBeatAt = useRef(0);
  const [controlError, setControlError] = useState('');
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);
  const decisions = useMemo(() => visibleDecisions(state), [state]);
  const selected = state.decisions.find((item) => item.seq === selectedId) ?? null;

  useEffect(() => {
    const fromUrl = Number(new URLSearchParams(window.location.search).get('d'));
    if (fromUrl && state.decisions.some((item) => item.seq === fromUrl)) setSelectedId(fromUrl);
  }, [state.decisions]);

  const select = useCallback((decision: DecisionMsg) => {
    const row = document.querySelector(`[data-seq="${decision.seq}"]`);
    setOriginRect(row?.getBoundingClientRect() ?? null);
    setSelectedId(decision.seq);
    const url = new URL(window.location.href);
    url.searchParams.set('d', String(decision.seq));
    window.history.replaceState(null, '', url);
  }, []);

  useEffect(() => {
    const latest = state.decisions[0];
    if (!latest || latest.decision === 'pass') return;
    select(latest);
    const now = Date.now();
    if (now - lastBeatAt.current < 2000) return;
    lastBeatAt.current = now;
    setBeating(true);
    const timer = setTimeout(() => setBeating(false), 560);
    return () => clearTimeout(timer);
  }, [state.decisions[0]?.seq, select]);

  const close = useCallback(() => {
    const previous = selectedId;
    const animations: Promise<unknown>[] = [];
    const desktop = document.querySelector<HTMLElement>('aside[aria-label="Decision evidence"]');
    if (desktop && originRect && window.innerWidth >= 1024) {
      const target = desktop.getBoundingClientRect();
      const scaleX = Math.max(0.08, originRect.width / target.width);
      const scaleY = Math.max(0.04, originRect.height / target.height);
      const dx = originRect.left - target.left;
      const dy = originRect.top - target.top;
      desktop.style.transformOrigin = 'top left';
      animations.push(desktop.animate([
        { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`, opacity: 0 },
      ], { duration: 160, easing: 'cubic-bezier(.65,0,.35,1)' }).finished);
    }
    const sheet = document.querySelector<HTMLElement>('[role="dialog"]');
    if (sheet) animations.push(sheet.animate([
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(16px)', opacity: 0 },
    ], { duration: 160, easing: 'cubic-bezier(.65,0,.35,1)' }).finished);
    const finish = () => {
      setSelectedId(null);
      const url = new URL(window.location.href);
      url.searchParams.delete('d');
      window.history.replaceState(null, '', url);
      requestAnimationFrame(() => {
        const active = document.activeElement;
        const shouldReturn = !active || active === document.body || active.closest('aside[aria-label="Decision evidence"], [role="dialog"]');
        if (shouldReturn) document.querySelector<HTMLButtonElement>(`[data-seq="${previous}"]`)?.focus();
      });
    };
    if (animations.length) void Promise.allSettled(animations).then(finish);
    else finish();
  }, [selectedId, originRect]);

  const stress = async (on: boolean) => {
    setControlError('');
    if (liveMode) {
      // The hosted server target is driven by the stream connection parameters.
      setStressOn(on);
      return;
    }
    const response = await fetch('/api/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'stress', on }) });
    if (!response.ok) {
      const data = await response.json().catch(() => ({ message: 'Stress control failed.' }));
      const message = data.message || 'Stress control failed.';
      setControlError(message);
      throw new Error(message);
    }
  };

  return (
    <main id="main" className="page-enter min-h-dvh pt-14">
      <div className="shell pb-20 pt-10 md:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="meta-label">Live workbench</p>
            <h1 className="mt-3 max-w-[20ch] font-[family-name:var(--font-sans)] text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Every verdict, with evidence.</h1>
            <p className="mt-4 max-w-[62ch] text-[16px] leading-[1.6] text-[var(--ink-soft)]">Watch each command reach the gate, inspect the predicted outcome, and exercise the local target without confusing replay for live telemetry.</p>
          </div>
          <span className="data-text border border-[var(--line)] px-3 py-2">{state.counts.total.toLocaleString()} / 2,000 buffered</span>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={liveMode}
            onClick={() => setLiveMode((value) => !value)}
            className="flex min-h-11 items-center gap-3 rounded-[2px] border border-[var(--line-strong)] px-3 py-2 text-left"
          >
            <span className={`relative h-5 w-9 shrink-0 rounded-full border border-[var(--line-strong)] ${liveMode ? 'bg-[var(--ink-soft)]' : 'bg-[var(--surface-3)]'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-[var(--bg)] transition-transform ${liveMode ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </span>
            <span>
              <span className="data-text block">Run the server target</span>
              <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">Live guard on the hosted server — no local QNX needed</span>
            </span>
          </button>
          {liveMode && (
            <span className="data-text border border-[var(--line)] px-3 py-2">scenario: {scenario}{stressOn ? ' · stress on' : ''}</span>
          )}
        </div>
        <div className="mt-6"><StatusStrip connection={state.connection} runDate={state.runDate} targetLabel={state.targetLabel} /></div>
        {liveMode && <div className="offline-strip mt-4 border-b border-[var(--line)] px-4 py-2 text-[13px] text-[var(--ink-soft)]">SERVER LIVE: the guard runs on this server using the same logic as the native C target, proven identical by the parity test. It is not a QNX target.</div>}
        {state.connection === 'replay' && <div className="offline-strip mt-4 flex items-center gap-2 border-b border-[color-mix(in_srgb,var(--limit)_35%,transparent)] bg-[color-mix(in_srgb,var(--limit)_10%,transparent)] px-4 py-2 text-[13px] text-[var(--limit)]">Bridge offline. Showing replay data from {state.runDate ?? 'fixture'} run.</div>}
        {state.connection === 'reconnecting' && <div className="offline-strip mt-4 border-b border-[var(--line)] px-4 py-2 text-[13px] text-[var(--ink-soft)]">Bridge connection interrupted. Reconnecting without discarding the current evidence.</div>}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)]">
          <div className="min-w-0 space-y-6">
            <section className="panel overflow-hidden" aria-label="Decision console">
              <GateBand connection={state.connection} counts={state.counts} filter={state.filter} onFilter={(filter) => dispatch({ type: 'filter', filter })} beating={beating} />
              <DecisionFeed decisions={decisions} selectedId={selectedId} onSelect={select} />
            </section>
            <ScenarioRunner connection={state.connection} scenario={state.scenario} liveMode={liveMode} onServerScenario={setScenario} />
            {controlError && <p role="alert" className="border-l-2 border-[var(--veto)] pl-3 text-[13px] text-[var(--veto)]">{controlError}</p>}
          </div>
          <div className="min-w-0 space-y-6">
            <EvidenceDrawer decision={selected} onClose={close} originRect={originRect} />
            <LatencyHistogram decisions={state.decisions} />
            <PartitionPanel partition={state.partitions} connection={state.connection} onStress={stress} liveMode={liveMode} />
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{state.counts.total} decisions, {state.counts.veto} veto. Connection {state.connection}.</p>
      </div>
    </main>
  );
}
