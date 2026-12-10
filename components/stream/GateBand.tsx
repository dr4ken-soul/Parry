'use client';

import { ConnectionState, DecisionFilter } from '@/lib/stream';
import { DecisionMsg } from '@/lib/contracts';

export default function GateBand({
  connection,
  counts,
  filter,
  onFilter,
  compact = false,
  beating = false,
}: {
  connection: ConnectionState;
  counts: { total: number; pass: number; limit: number; veto: number };
  filter?: DecisionFilter;
  onFilter?: (filter: DecisionFilter) => void;
  compact?: boolean;
  beating?: boolean;
}) {
  const filters: DecisionFilter[] = ['all', 'pass', 'limit', 'veto'];
  return (
    <div className={`pointer-events-none relative z-20 md:sticky md:top-14 flex items-center justify-between gap-4 border-y border-[var(--line-strong)] bg-[var(--bg)]/95 px-4 py-2.5 backdrop-blur-md ${beating ? 'veto-beat' : ''}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${connection === 'reconnecting' ? 'reconnecting-dot bg-[var(--limit)]' : connection === 'live' ? 'bg-[var(--pass)]' : connection === 'replay' ? 'bg-[var(--limit)]' : 'bg-[var(--ink-muted)]'}`} />
        <span className="meta-label shrink-0">Gate · /dev/parry</span>
        <span className={`rounded-[2px] border border-[var(--line-strong)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] ${connection === 'replay' ? 'text-[var(--limit)]' : 'text-[var(--ink-soft)]'}`}>{connection}</span>
      </div>
      {compact ? (
        <span className="data-text shrink-0">{counts.total} decisions</span>
      ) : (
        <div className="scrollbar-hidden pointer-events-auto flex items-center gap-1 overflow-x-auto" aria-label="Filter decisions">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => onFilter?.(item)}
              className={`min-h-11 rounded-[2px] border px-3 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.08em] transition-colors ${filter === item ? 'border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--ink)]' : 'border-transparent text-[var(--ink-muted)] hover:bg-[var(--field)] hover:text-[var(--ink)]'}`}
            >
              {item} {item === 'all' ? counts.total : counts[item]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
