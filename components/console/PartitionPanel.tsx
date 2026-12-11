'use client';

import { useEffect, useState } from 'react';
import { PartitionMsg } from '@/lib/contracts';
import { ConnectionState } from '@/lib/stream';

export default function PartitionPanel({ partition, connection, onStress, liveMode }: { partition: PartitionMsg | null; connection: ConnectionState; onStress: (on: boolean) => Promise<void>; liveMode?: boolean }) {
  const [requestedStress, setRequestedStress] = useState<boolean | null>(null);
  useEffect(() => setRequestedStress(null), [partition?.hog_pct]);
  const stress = requestedStress ?? partition?.hog_pct != null;
  const values = [
    { label: 'guard', value: partition?.guard_pct, display: partition ? `${partition.guard_pct.toFixed(1)}%` : 'pending' },
    { label: 'sim', value: partition?.sim_pct, display: partition ? `${partition.sim_pct.toFixed(1)}%` : 'pending' },
    { label: 'hog', value: partition?.hog_pct, display: partition?.hog_pct != null ? `${partition.hog_pct.toFixed(1)}%` : requestedStress ? 'requested' : 'pending' },
  ];
  const toggle = async () => {
    const next = !stress;
    try {
      await onStress(next);
      setRequestedStress(next);
    } catch {
      // ConsoleApp displays the named bridge error; do not claim the request succeeded.
    }
  };
  return (
    <section className="panel p-5" aria-labelledby="partition-title">
      <div className="flex items-center justify-between gap-4"><h2 id="partition-title" className="meta-label">Partitions / scheduling</h2><span className="data-text text-[var(--ink-muted)]">observed</span></div>
      <div className="mt-5 space-y-4">
        {values.map(({ label, value, display }) => <div key={label}><div className="mb-2 flex justify-between"><span className="data-text capitalize">{label}</span><span className="data-text">{display}</span></div><div className="h-1.5 bg-[var(--surface-3)]"><div className="h-full bg-[var(--ink-soft)] transition-[width] duration-200" style={{ width: `${Math.min(100, value ?? 0)}%` }} /></div></div>)}
      </div>
      <button type="button" role="switch" aria-checked={stress} disabled={!liveMode && connection !== 'live'} onClick={() => void toggle()} className="mt-6 flex min-h-11 w-full items-center justify-between rounded-[2px] border border-[var(--line-strong)] px-3 py-2 text-left disabled:opacity-45">
        <span><span className="data-text block">CPU stress</span><span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">{liveMode ? 'Runs a real CPU hog on the server target' : connection !== 'live' ? 'Requires the server target or a local live target' : requestedStress != null ? 'Request accepted; partition measurement pending' : 'Run the hog outside the guard partition'}</span></span>
        <span aria-hidden="true" className={`relative h-5 w-9 rounded-full border border-[var(--line-strong)] ${stress ? 'bg-[var(--ink-soft)]' : 'bg-[var(--surface-3)]'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-[var(--bg)] transition-transform ${stress ? 'translate-x-4' : 'translate-x-0.5'}`} /></span>
      </button>
    </section>
  );
}
