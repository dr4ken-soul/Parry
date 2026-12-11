import { ConnectionState } from '@/lib/stream';

export default function StatusStrip({ connection, runDate, targetLabel }: { connection: ConnectionState; runDate?: string; targetLabel?: string | null }) {
  const live = connection === 'live';
  return (
    <div className="panel flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3" aria-label="Connection status">
      {[
        ['Bridge', connection],
        ['Target', live ? (targetLabel ? `live · ${targetLabel}` : 'connected target') : connection === 'replay' ? `fixture ${runDate ?? ''}` : 'unavailable'],
        ['Partitions', live ? 'observed' : 'replay / pending'],
      ].map(([label, value]) => <div key={label} className="flex items-center gap-2"><span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-[var(--pass)]' : connection === 'reconnecting' ? 'reconnecting-dot bg-[var(--limit)]' : 'bg-[var(--ink-muted)]'}`} /><span className="meta-label">{label}</span><span className="data-text text-[11px] capitalize">{value}</span></div>)}
    </div>
  );
}
