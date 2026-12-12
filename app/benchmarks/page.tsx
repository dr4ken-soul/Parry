import type { Metadata } from 'next';
import Link from 'next/link';
import { BenchResults, SchedStressResults, micros, readBenchResults, readSchedStressResults } from '@/lib/bench';

export const metadata: Metadata = { title: 'Benchmarks', description: 'Measured Parry guard overhead and reproduction method.' };
export const dynamic = 'force-static';

function ResultTable({ result, target }: { result: BenchResults | null; target: string }) {
  const values = result ? [
    ['Samples', result.samples.toLocaleString()],
    ['p50', `${micros(result.p50_ns)} µs`],
    ['p99', `${micros(result.p99_ns)} µs`],
    ['p99.9', `${micros(result.p999_ns)} µs`],
    ['Maximum', `${micros(result.max_ns)} µs`],
  ] : [];
  return (
    <section className="panel overflow-hidden" aria-label={`${target} results`}>
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3"><h2 className="data-text">{target}</h2><span className="meta-label">{result ? `Generated ${result.generated}` : 'Pending'}</span></div>
      {result ? <dl>{values.map(([label, value]) => <div key={label} className="flex min-h-12 items-center justify-between border-b border-[var(--line)] px-4 last:border-b-0"><dt className="text-[13px] text-[var(--ink-soft)]">{label}</dt><dd className="data-text">{value}</dd></div>)}</dl> : <p className="p-5 text-[14px] text-[var(--ink-muted)]">No measured run on record yet for this target.</p>}
    </section>
  );
}

function Distribution({ result, target }: { result: BenchResults | null; target: string }) {
  const values = result ? [result.p50_ns, result.p99_ns, result.p999_ns, result.max_ns] : [];
  const labels = ['p50', 'p99', 'p99.9', 'max'];
  const max = Math.max(...values, 1);
  return (
    <section className="panel p-5">
      <h2 className="meta-label">{target} distribution</h2>
      {result ? <svg viewBox="0 0 320 150" role="img" aria-label={`${target} percentile latency bars`} className="mt-5 w-full">{values.map((value, index) => { const height = Math.max(2, (value / max) * 105); return <g key={labels[index]}><rect x={index * 78 + 12} y={120 - height} width="48" height={height} fill="var(--surface-3)" /><text x={index * 78 + 36} y="138" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="var(--font-mono)">{labels[index]}</text><text x={index * 78 + 36} y={112 - height} textAnchor="middle" fill="var(--ink-soft)" fontSize="9" fontFamily="var(--font-mono)">{micros(value)}</text></g>; })}</svg> : <div className="mt-5 flex h-[150px] items-center justify-center text-[13px] text-[var(--ink-muted)]">Waiting for a measured run</div>}
      <p className="text-[11px] text-[var(--ink-muted)]">Percentile bars in microseconds; raw sample counts are in the result table.</p>
    </section>
  );
}

function SchedulingPanel({ result }: { result: SchedStressResults | null }) {
  if (!result) {
    return (
      <section className="panel p-5">
        <h2 className="meta-label">Scheduling stress</h2>
        <div className="mt-5 flex h-[86px] items-center justify-center text-[13px] text-[var(--ink-muted)]">Waiting for a measured run</div>
      </section>
    );
  }
  const values: [string, string][] = [
    ['Guard policy', `${result.guard_policy} · priority ${result.guard_priority}`],
    ['Load generator', `${result.hog_policy} · priority ${result.hog_priority}`],
    ['Guard budget', `${micros(result.guard_budget_ns)} µs / ${micros(result.guard_period_ns)} µs period`],
    ['Samples', result.samples.toLocaleString()],
    ['p50', `${micros(result.p50_ns)} µs`],
    ['p99', `${micros(result.p99_ns)} µs`],
    ['p99.9', `${micros(result.p999_ns)} µs`],
    ['Maximum', `${micros(result.max_ns)} µs`],
  ];
  return (
    <section className="panel p-5">
      <h2 className="meta-label">Scheduling stress · measured on {result.target}</h2>
      <p className="mt-3 text-[13px] leading-6 text-[var(--ink-soft)]">
        The guard runs under <code>{result.guard_policy}</code> while a load generator runs at
        {' '}<code>{result.hog_policy}</code> priority {result.hog_priority}, so the load cannot
        preempt the guard. Timed with <code>{result.latency_clock}</code> on the target.
      </p>
      <dl className="mt-4">{values.map(([label, value]) => (
        <div key={label} className="flex min-h-11 items-center justify-between border-b border-[var(--line)] last:border-b-0">
          <dt className="text-[13px] text-[var(--ink-soft)]">{label}</dt>
          <dd className="data-text">{value}</dd>
        </div>
      ))}</dl>
      <p className="mt-4 text-[11px] leading-5 text-[var(--ink-muted)]">
        QNX OS 8.0 does not provide adaptive partitioning, so this is a priority-isolation
        result and is labelled as such: {result.strategy}.
      </p>
    </section>
  );
}

export default function BenchmarksPage() {
  const results = readBenchResults();
  const stress = readSchedStressResults();
  const runs = results?.runs?.length ? results.runs : results ? [results] : [];
  const qnx = runs.find((run) => run.target === 'qnx-8.0-qemu-x86_64') ?? null;
  const linux = runs.find((run) => run.target === 'linux-baseline') ?? null;
  return (
    <main id="main" className="page-enter min-h-dvh pt-14">
      <div className="shell max-w-[900px] pb-24 pt-16 md:pt-20">
        <p className="meta-label">Benchmarks</p>
        <h1 className="mt-3 font-[family-name:var(--font-sans)] text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">What the guard actually costs</h1>
        <p className="prose-measure mt-5 text-[16px] leading-[1.6] text-[var(--ink-soft)]">QNX measurements use <code>ClockCycles()</code> on the QEMU x86_64 target. The Linux baseline uses <code>clock_gettime</code> over the same command and model path. Percentiles are computed from raw samples, not estimated.</p>
        {!results && <div className="panel mt-10 p-6"><p className="data-text">No measured run on record yet</p><p className="mt-3 text-[14px] leading-6 text-[var(--ink-muted)]">The site will not show a latency figure until the harness writes bench/results.json from an actual run.</p></div>}
        <div className="mt-10 grid gap-6 md:grid-cols-2"><ResultTable result={qnx} target="QNX 8.0 / QEMU" /><ResultTable result={linux} target="Linux baseline" /></div>
        <div className="mt-6 grid gap-6 md:grid-cols-2"><Distribution result={qnx} target="QNX 8.0" /><Distribution result={linux} target="Linux" /></div>
        <div className="mt-6"><SchedulingPanel result={stress} /></div>
        <section className="mt-12 border-t border-[var(--line)] pt-8">
          <p className="meta-label">Reproduce</p>
          <h2 className="mt-3 text-[20px] font-semibold">Read the harness before trusting the numbers</h2>
          <p className="mt-3 text-[14px] leading-6 text-[var(--ink-soft)]">The source, sample count, target, generation time and raw percentiles stay in the repository. A design budget is never substituted for a measured value.</p>
          <Link href="/docs#bench" className="btn-secondary mt-5">Open benchmark instructions</Link>
        </section>
      </div>
    </main>
  );
}
