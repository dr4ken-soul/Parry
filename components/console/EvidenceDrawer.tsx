'use client';

import { KeyboardEvent, useEffect, useLayoutEffect, useRef } from 'react';
import { DecisionMsg } from '@/lib/contracts';
import VerdictChip from '@/components/stream/VerdictChip';

const reasonCopy: Record<string, { title: string; body: string }> = {
  joint_limit: { title: 'Joint limit', body: 'The requested position crosses the configured joint envelope. A limit returns the clamped command.' },
  velocity: { title: 'Velocity', body: 'The requested joint velocity crosses the configured safety threshold.' },
  collision: { title: 'Collision risk', body: 'The model predicts that continuing this command could produce a collision. A veto sends no command to the plant.' },
  workspace: { title: 'Workspace', body: 'The command leaves the permitted operating workspace.' },
  payload: { title: 'Payload', body: 'The payload exceeds the range covered by the modelled safe envelope.' },
};

function Evidence({ decision }: { decision: DecisionMsg }) {
  const reason = decision.reason ? reasonCopy[decision.reason] : { title: 'Safe envelope', body: 'The current command and predicted outcome remain inside the modelled safe envelope.' };
  return (
    <div className="drawer-open">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="meta-label">Decision #{decision.seq}</p>
          <h2 className="mt-2 font-[family-name:var(--font-sans)] text-[20px] font-semibold">{reason.title}</h2>
        </div>
        <VerdictChip verdict={decision.decision} />
      </div>
      <div className="mt-6 border-l border-[var(--line)] pl-3">
        <p className="meta-label">Guard latency</p>
        <p className="mt-2 font-[family-name:var(--font-mono)] text-[40px] font-medium leading-none tracking-[-0.02em] tabular-nums">{(decision.latency_ns / 1000).toFixed(1)}<span className="ml-2 text-[18px] text-[var(--ink-muted)]">µs</span></p>
      </div>
      <p className="mt-5 text-[14px] leading-6 text-[var(--ink-soft)]">{reason.body}</p>
      <dl className="mt-6 grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)]">
        <div className="bg-[var(--surface)] p-3"><dt className="meta-label">Risk</dt><dd className="data-text mt-1">{decision.risk.toFixed(2)}</dd></div>
        <div className="bg-[var(--surface)] p-3"><dt className="meta-label">Collision</dt><dd className="data-text mt-1">{decision.predicted.collision.toFixed(2)}</dd></div>
        <div className="bg-[var(--surface)] p-3"><dt className="meta-label">Guard CPU</dt><dd className="data-text mt-1">{decision.partition.cpu_pct.toFixed(1)}%</dd></div>
        <div className="bg-[var(--surface)] p-3"><dt className="meta-label">Budget</dt><dd className="data-text mt-1">{(decision.partition.budget_ns / 1000).toFixed(0)} µs design</dd></div>
      </dl>
      <div className="mt-6">
        <p className="meta-label">Predicted joint overshoot</p>
        <div className="mt-3 space-y-3">
          {decision.predicted.overshoot.map((value, index) => (
            <div key={index} className="grid grid-cols-[48px_1fr_52px] items-center gap-3">
              <span className="data-text text-[var(--ink-muted)]">J{index + 1}</span>
              <div className="h-1.5 bg-[var(--surface-3)]"><div className="h-full bg-[var(--ink-soft)] transition-[width] duration-200" style={{ width: `${Math.min(100, Math.max(2, value * 100))}%` }} /></div>
              <span className="data-text text-right">{value.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6">
        <p className="meta-label">Applied command</p>
        <p className="data-text mt-2 break-all">{decision.applied ? decision.applied.map((v) => v.toFixed(3)).join(' · ') : decision.decision === 'veto' ? 'No command forwarded' : 'Original command forwarded'}</p>
      </div>
      <details className="mt-6 border-t border-[var(--line)] pt-4">
        <summary className="min-h-11 py-2 font-[family-name:var(--font-mono)] text-[12px] text-[var(--ink-soft)]">Raw decision JSON</summary>
        <pre className="scrollbar-hidden max-h-64 overflow-auto bg-[var(--bg)] p-3 font-[family-name:var(--font-mono)] text-[11px] leading-5 text-[var(--ink-soft)]">{JSON.stringify(decision, null, 2)}</pre>
      </details>
    </div>
  );
}

export default function EvidenceDrawer({ decision, onClose, originRect }: { decision: DecisionMsg | null; onClose: () => void; originRect: DOMRect | null }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const desktopRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!decision || !originRect || !desktopRef.current || window.innerWidth < 1024) return;
    const target = desktopRef.current.getBoundingClientRect();
    const scaleX = Math.max(0.08, originRect.width / target.width);
    const scaleY = Math.max(0.04, originRect.height / target.height);
    const translateX = originRect.left - target.left;
    const translateY = originRect.top - target.top;
    desktopRef.current.animate([
      { transform: `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY})`, opacity: 0.55 },
      { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
    ], { duration: 320, easing: 'cubic-bezier(.65,0,.35,1)' });
  }, [decision?.seq, originRect]);
  useEffect(() => { if (decision) headingRef.current?.focus(); }, [decision?.seq]);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const controls = Array.from(sheetRef.current.querySelectorAll<HTMLElement>('button, summary, [tabindex="0"]')).filter((node) => !node.hasAttribute('disabled'));
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };

  const closeButton = <button type="button" onClick={onClose} aria-label="Close evidence" className="flex h-11 w-11 items-center justify-center rounded-[2px] border border-[var(--line)] text-[20px] text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]">×</button>;
  return (
    <>
      <aside ref={desktopRef} aria-label="Decision evidence" className="hidden rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-5 lg:sticky lg:top-[136px] lg:block lg:max-h-[calc(100dvh-160px)] lg:overflow-y-auto">
        {decision ? <><div className="mb-4 flex justify-end">{closeButton}</div><h2 ref={headingRef} tabIndex={-1} className="sr-only">Decision evidence</h2><Evidence decision={decision} /></> : <div className="py-8"><p className="meta-label">Evidence</p><p className="mt-3 text-[14px] text-[var(--ink-muted)]">Select a decision to inspect its model evidence and measured latency.</p></div>}
      </aside>
      {decision && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={onClose}>
          <div ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="evidence-sheet-title" onKeyDown={trapFocus} onClick={(event) => event.stopPropagation()} className="sheet-open fixed inset-x-0 bottom-0 max-h-[72dvh] overflow-y-auto rounded-t-[2px] border-t border-[var(--line-strong)] bg-[var(--surface)] p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between"><h2 id="evidence-sheet-title" ref={headingRef} tabIndex={-1} className="meta-label">Decision evidence</h2>{closeButton}</div>
            <Evidence decision={decision} />
          </div>
        </div>
      )}
    </>
  );
}
