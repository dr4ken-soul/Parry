import { DecisionMsg, percentile } from '@/lib/contracts';

export default function LatencyHistogram({ decisions }: { decisions: DecisionMsg[] }) {
  const samples = decisions.map((item) => item.latency_ns).sort((a, b) => a - b);
  if (samples.length === 0) return <section className="panel p-5"><p className="meta-label">Latency</p><p className="mt-3 text-[14px] text-[var(--ink-muted)]">Waiting for samples</p></section>;
  const max = Math.max(...samples, 1);
  const buckets = Array.from({ length: 8 }, (_, index) => {
    const start = (max / 8) * index;
    const end = index === 7 ? Infinity : (max / 8) * (index + 1);
    return { start, end, count: samples.filter((sample) => sample >= start && sample < end).length };
  });
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 1);
  const stats = [
    ['p50', percentile(samples, 0.5)],
    ['p99', percentile(samples, 0.99)],
    ['p99.9', percentile(samples, 0.999)],
    ['max', max],
  ] as const;
  return (
    <section className="panel p-5" aria-labelledby="latency-title">
      <div className="flex items-center justify-between"><h2 id="latency-title" className="meta-label">Guard latency</h2><span className="data-text text-[var(--ink-muted)]">n={samples.length}</span></div>
      <svg viewBox="0 0 320 110" role="img" aria-label="Latency histogram" className="mt-5 h-[110px] w-full">
        {buckets.map((bucket, index) => {
          const height = bucket.count === 0 ? 1 : (bucket.count / maxCount) * 82;
          return <rect key={index} x={index * 40 + 4} y={94 - height} width="30" height={height} fill={index === buckets.length - 1 ? 'var(--ink-soft)' : 'var(--surface-3)'} className="transition-[fill] duration-300"><title>{`${(bucket.start / 1000).toFixed(1)} µs: ${bucket.count} samples`}</title></rect>;
        })}
        <line x1="0" y1="95" x2="320" y2="95" stroke="var(--line-strong)" />
        <text x="0" y="108" fill="var(--ink-muted)" fontSize="9" fontFamily="var(--font-mono)">0 µs</text>
        <text x="320" y="108" textAnchor="end" fill="var(--ink-muted)" fontSize="9" fontFamily="var(--font-mono)">{(max / 1000).toFixed(1)} µs</text>
      </svg>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {stats.map(([label, value]) => <div key={label}><p className="meta-label">{label}</p><p className="data-text mt-1">{(value / 1000).toFixed(1)}</p></div>)}
      </div>
      <details className="mt-4 border-t border-[var(--line)] pt-3">
        <summary className="min-h-11 py-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--ink-soft)]">Text table</summary>
        <table className="w-full font-[family-name:var(--font-mono)] text-[11px] text-[var(--ink-soft)]"><caption className="sr-only">Raw latency percentiles in microseconds</caption><tbody>{stats.map(([label, value]) => <tr key={label} className="border-t border-[var(--line)]"><th className="py-2 text-left font-normal">{label}</th><td className="py-2 text-right">{(value / 1000).toFixed(1)} µs</td></tr>)}</tbody></table>
      </details>
    </section>
  );
}
