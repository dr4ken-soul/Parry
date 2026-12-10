import { Verdict } from '@/lib/contracts';

const colours: Record<Verdict, string> = { pass: 'var(--pass)', limit: 'var(--limit)', veto: 'var(--veto)' };

export default function VerdictChip({ verdict }: { verdict: Verdict }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.1em]"
      style={{ borderColor: `color-mix(in srgb, ${colours[verdict]} 40%, transparent)`, color: colours[verdict] }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: colours[verdict] }} />
      {verdict}
    </span>
  );
}
