import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="shell min-h-dvh pb-24 pt-32">
      <p className="meta-label">404</p>
      <h1 className="mt-4 text-[32px] font-semibold">This route is outside the guard path.</h1>
      <Link href="/" className="btn-primary mt-8">Return to overview</Link>
    </main>
  );
}
