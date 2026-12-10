import Link from 'next/link';
import { micros, readBenchResults } from '@/lib/bench';
import Reveal from '@/components/ui/Reveal';

export default function EvidenceTeaser() {
  const results = readBenchResults();
  const cells = results ? [
    ['Guard overhead p99.9', `${micros(results.p999_ns)} µs`],
    ['Target under test', results.target],
    ['Samples', results.samples.toLocaleString()],
  ] : [
    ['Guard overhead p99.9', 'Measurement pending first run'],
    ['Control loop under stress', 'Measurement pending first run'],
    ['Model forward pass WCET', 'Measurement pending first run'],
  ];
  return (
    <section className="border-y border-[var(--line)] bg-[var(--surface)] py-20 md:py-24" aria-labelledby="evidence-title">
      <div className="shell">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div><p className="meta-label">Evidence</p><h2 id="evidence-title" className="mt-3 font-[family-name:var(--font-sans)] text-[20px] font-semibold md:text-[24px]">Measured, not promised</h2></div>
            <Link href="/benchmarks" className="btn-secondary">Inspect the method</Link>
          </div>
          <div className="mt-10 grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
            {cells.map(([label, value]) => <div key={label} className="bg-[var(--bg)] p-5"><p className="meta-label">{label}</p><p className="mt-3 font-[family-name:var(--font-mono)] text-[18px] leading-6 tabular-nums">{value}</p></div>)}
          </div>
          <p className="mt-4 text-[13px] text-[var(--ink-muted)]">{results ? `Generated ${results.generated}. Values are read directly from bench/results.json.` : 'Figures appear after the first harness run. Nothing on this site is estimated.'}</p>
        </Reveal>
      </div>
    </section>
  );
}
