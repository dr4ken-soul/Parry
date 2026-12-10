'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Brand from '@/components/ui/Brand';

const links = [
  { href: '/console', label: 'Console' },
  { href: '/benchmarks', label: 'Benchmarks' },
  { href: '/docs', label: 'Docs' },
];

export default function TopBar() {
  const pathname = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="shell flex h-full items-center gap-5">
        <Link href="/" aria-label="Parry home" className="flex shrink-0 items-center rounded-[2px]"><Brand priority /></Link>
        <span aria-hidden="true" className="hidden h-4 w-px bg-[var(--line)] sm:block" />
        <span className="meta-label hidden shrink-0 sm:block">QNX 8.0</span>
        <nav aria-label="Primary navigation" className="scrollbar-hidden ml-auto flex h-full items-center gap-5 overflow-x-auto">
          <Link href="/" className={`relative flex h-full items-center whitespace-nowrap font-[family-name:var(--font-mono)] text-[12px] uppercase tracking-[0.12em] ${pathname === '/' ? 'text-[var(--ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-soft)]'}`}>Overview</Link>
          {links.map((link) => {
            const active = pathname === link.href;
            return <Link key={link.href} href={link.href} className={`relative flex h-full items-center whitespace-nowrap font-[family-name:var(--font-mono)] text-[12px] uppercase tracking-[0.12em] ${active ? 'text-[var(--ink)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-soft)]'}`}>{link.label}</Link>;
          })}
        </nav>
      </div>
    </header>
  );
}
