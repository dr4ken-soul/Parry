'use client';

import { KeyboardEvent, useEffect, useRef } from 'react';
import { DecisionMsg } from '@/lib/contracts';
import VerdictChip from './VerdictChip';

const reasonCopy: Record<string, string> = {
  joint_limit: 'Commanded joint position exceeds its safe envelope',
  velocity: 'Commanded velocity exceeds the configured limit',
  collision: 'Predicted collision risk crosses the veto threshold',
  workspace: 'Command leaves the permitted workspace',
  payload: 'Payload exceeds the modelled safe range',
};

export default function DecisionFeed({
  decisions,
  selectedId,
  onSelect,
  emptyCopy = 'Waiting for decisions',
  compact = false,
}: {
  decisions: DecisionMsg[];
  selectedId?: number | null;
  onSelect?: (decision: DecisionMsg) => void;
  emptyCopy?: string;
  compact?: boolean;
}) {
  const rowRefs = useRef(new Map<number, HTMLButtonElement>());
  useEffect(() => {
    if (selectedId != null) rowRefs.current.get(selectedId)?.focus({ preventScroll: true });
  }, [selectedId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onSelect || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    const index = selectedId == null ? -1 : decisions.findIndex((item) => item.seq === selectedId);
    const next = event.key === 'ArrowDown' ? Math.min(decisions.length - 1, index + 1) : Math.max(0, index <= 0 ? 0 : index - 1);
    if (decisions[next]) onSelect(decisions[next]);
  };

  if (decisions.length === 0) return <div className="p-6 text-[14px] text-[var(--ink-muted)]">{emptyCopy}</div>;
  return (
    <div aria-label="Decision stream" onKeyDown={onKeyDown}>
      {decisions.map((decision) => (
        <button
          key={decision.seq}
          ref={(node) => { if (node) rowRefs.current.set(decision.seq, node); else rowRefs.current.delete(decision.seq); }}
          type="button"
          data-selected={selectedId === decision.seq}
          data-seq={decision.seq}
          data-decision={decision.decision}
          onClick={() => onSelect?.(decision)}
          className="decision-row relative grid min-h-14 w-full scroll-mt-36 scroll-mb-36 grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 border-b border-l-2 border-b-[var(--line)] border-l-transparent px-3 py-3 text-left transition-colors duration-[120ms] hover:bg-[var(--surface-2)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ink)] data-[selected=true]:bg-[var(--surface-2)] data-[decision=pass]:border-l-[var(--pass)] data-[decision=limit]:border-l-[var(--limit)] data-[decision=veto]:border-l-[var(--veto)] md:grid-cols-[64px_minmax(0,1fr)_auto]"
          aria-label={`Inspect decision ${decision.seq}: ${decision.decision}`}
        >
          <span className="data-text text-[var(--ink-muted)]">#{decision.seq}</span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] text-[var(--ink-soft)]">{decision.reason ? reasonCopy[decision.reason] : 'Within the modelled safe envelope'}</span>
            {!compact && <span className="data-text mt-1 block text-[11px] text-[var(--ink-muted)]">{(decision.latency_ns / 1000).toFixed(1)} µs · risk {decision.risk.toFixed(2)}</span>}
          </span>
          <VerdictChip verdict={decision.decision} />
        </button>
      ))}
    </div>
  );
}
