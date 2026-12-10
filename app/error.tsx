'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="shell min-h-dvh pb-24 pt-32">
      <p className="meta-label">Route error</p>
      <h1 className="mt-4 text-[32px] font-semibold">The console could not render this view.</h1>
      <p className="mt-4 max-w-[62ch] text-[var(--ink-soft)]">No telemetry has been marked live as a result of this error. {error.digest ? `Reference: ${error.digest}` : ''}</p>
      <button type="button" onClick={reset} className="btn-primary mt-8">Try again</button>
    </main>
  );
}
