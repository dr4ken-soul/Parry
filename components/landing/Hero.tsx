import Image from 'next/image';
import Link from 'next/link';
import HeroStream from '@/components/stream/HeroStream';
import heroMetal from '@/assets/a1-hero-metal-macro.jpg';

export default function Hero() {
  return (
    <section className="short-viewport-hero relative overflow-hidden border-b border-[var(--line)] pb-20 pt-32 md:pb-28 md:pt-40">
      <Image src={heroMetal} alt="" aria-hidden="true" fill priority sizes="100vw" className="pointer-events-none object-cover opacity-[0.18]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--bg)_0%,rgba(10,13,16,.88)_45%,rgba(10,13,16,.4)_100%)]" aria-hidden="true" />
      <div className="shell relative grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-center">
        <div>
          <p className="meta-label">Parry · QNX 8.0</p>
          <h1 className="mt-5 max-w-[20ch] font-[family-name:var(--font-sans)] text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Every command gets one last look.</h1>
          <p className="mt-6 max-w-[56ch] text-[16px] leading-[1.6] text-[var(--ink-soft)]">Parry is a motion-safety guard for QNX 8.0. It reads each command before the actuator does, and passes it, reshapes it, or stops it cold.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/console" className="btn-primary">Open the console</Link>
            <Link href="/docs" className="btn-secondary">Read the docs</Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line)] pt-5 text-[12px] text-[var(--ink-muted)]">
            <span>resmgr / devctl</span><span>pass · limit · veto</span><span>measured on every command</span>
          </div>
        </div>
        <HeroStream />
      </div>
    </section>
  );
}
