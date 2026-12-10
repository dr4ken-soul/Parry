'use client';

import Link from 'next/link';
import { CSSProperties, PointerEvent } from 'react';
import Brand from '@/components/ui/Brand';

export default function Footer() {
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--sheen-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
    event.currentTarget.style.setProperty('--sheen-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
  };
  const reset = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--sheen-x', '50%');
    event.currentTarget.style.setProperty('--sheen-y', '20%');
  };
  return (
    <footer className="border-t border-[var(--line)] pb-12 pt-24">
      <div className="shell">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" aria-label="Parry home"><Brand /></Link>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-5 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            <Link className="hover:text-[var(--ink)]" href="/console">Console</Link>
            <Link className="hover:text-[var(--ink)]" href="/benchmarks">Benchmarks</Link>
            <Link className="hover:text-[var(--ink)]" href="/docs">Docs</Link>
            <a className="hover:text-[var(--ink)]" href="https://github.com/dr4ken-soul/Parry">GitHub</a>
          </nav>
        </div>
        <div className="mt-16 overflow-hidden" onPointerMove={onPointerMove} onPointerLeave={reset}>
          <div className="giant-wordmark" aria-hidden="true">PARRY</div>
          <span className="sr-only">Parry</span>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-4">
          {[
            ['Target', 'QNX 8.0 / QEMU x86_64'],
            ['Guard node', '/dev/parry'],
            ['Licence', 'MIT'],
            ['Status', 'every figure measured'],
          ].map(([label, value]) => <div key={label} className="bg-[var(--surface)] px-4 py-3"><p className="meta-label">{label}</p><p className="data-text mt-1 break-words">{value}</p></div>)}
        </div>
        <p className="mt-5 text-[13px] text-[var(--ink-muted)]">Every figure on this site is measured. Replay data is labelled.</p>
        <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-[var(--line)] pt-5 text-[12px] text-[var(--ink-muted)]">
          <span>© {new Date().getFullYear()} Parry · Built for the QNX Global Hackathon</span>
          <Link href="/docs#licence" className="hover:text-[var(--ink)]">MIT</Link>
        </div>
      </div>
    </footer>
  );
}
