import Link from 'next/link';
import Reveal from '@/components/ui/Reveal';

const steps = [
  ['01', 'Get QNX SDP 8.0', 'Register for the free non-commercial QNX Everywhere package and install the x86_64 toolchain.'],
  ['02', 'Boot the demo image', 'Build the guard with qcc and boot QNX in QEMU with telemetry and control forwarded to localhost.'],
  ['03', 'Watch the guard work', 'Start the Node bridge and open the console. Live and replay states stay explicitly separated.'],
];

export default function QuickStart() {
  return (
    <section className="shell py-20 md:py-28" aria-labelledby="quickstart-title">
      <Reveal>
        <p className="meta-label">Reproduce it</p>
        <h2 id="quickstart-title" className="mt-3 font-[family-name:var(--font-sans)] text-[20px] font-semibold md:text-[24px]">Run it yourself</h2>
        <div className="mt-10 grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
          {steps.map(([number, title, body]) => <div key={number} className="bg-[var(--bg)] p-5"><span className="data-text text-[var(--ink-muted)]">{number}</span><h3 className="mt-5 text-[18px] font-semibold">{title}</h3><p className="mt-3 text-[14px] leading-6 text-[var(--ink-soft)]">{body}</p></div>)}
        </div>
        <Link href="/docs" className="btn-secondary mt-8">Open the docs</Link>
      </Reveal>
    </section>
  );
}
