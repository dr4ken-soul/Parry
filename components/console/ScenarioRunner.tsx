'use client';

import { useEffect, useState } from 'react';
import { ScenarioMsg } from '@/lib/contracts';
import { ConnectionState } from '@/lib/stream';

const scenarios = [
  ['baseline_safe', 'Nominal command path'],
  ['joint_limit', 'Clamp an excessive joint command'],
  ['collision', 'Reject a predicted collision'],
  ['cpu_stress', 'Hold timing with a partition hog'],
] as const;

export default function ScenarioRunner({
  connection,
  scenario,
  liveMode,
  onServerScenario,
}: {
  connection: ConnectionState;
  scenario: ScenarioMsg | null;
  liveMode: boolean;
  onServerScenario?: (name: string) => void;
}) {
  const [running, setRunning] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - start), 100);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (scenario?.state === 'done' || scenario?.state === 'stopped' || scenario?.state === 'failed') setRunning(null);
  }, [scenario]);

  const controlsEnabled = liveMode || connection === 'live';

  const control = async (body: object) => {
    const response = await fetch('/api/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!response.ok) {
      const data = await response.json().catch(() => ({ message: 'Control request failed.' }));
      throw new Error(data.message || 'Control request failed.');
    }
  };
  const run = async (name: string) => {
    setError('');
    if (liveMode) {
      onServerScenario?.(name);
      setRunning(name);
      setElapsed(0);
      return;
    }
    try { await control({ action: 'scenario', name }); setRunning(name); setElapsed(0); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Control request failed.'); }
  };
  const stop = async () => {
    if (liveMode) {
      onServerScenario?.('baseline_safe');
      setRunning(null);
      return;
    }
    try { await control({ action: 'stop' }); setRunning(null); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Stop failed.'); }
  };
  return (
    <section className="panel p-5" aria-labelledby="scenario-title">
      <div className="flex items-center justify-between gap-4"><div><h2 id="scenario-title" className="meta-label">Scenario runner</h2><p className="mt-2 text-[13px] text-[var(--ink-muted)]">{liveMode ? 'Runs against the server target.' : 'Affects only the local QEMU simulation.'}</p></div>{running && <span className="data-text">{(elapsed / 1000).toFixed(1)} s</span>}</div>
      <div className="mt-4 divide-y divide-[var(--line)]">
        {scenarios.map(([name, description]) => <div key={name} className="flex items-center justify-between gap-3 py-3"><div><p className="data-text">{name}</p><p className="mt-1 text-[12px] text-[var(--ink-muted)]">{description}</p></div><button type="button" disabled={!controlsEnabled || Boolean(running)} onClick={() => void run(name)} className="btn-secondary min-h-11 shrink-0 px-3 text-[12px]">{running === name ? 'Running' : 'Run'}</button></div>)}
      </div>
      {running && <button type="button" onClick={() => void stop()} className="btn-secondary mt-3 w-full">Stop scenario</button>}
      {!controlsEnabled && <p className="mt-4 border-l border-[var(--limit)] pl-3 text-[12px] leading-5 text-[var(--ink-muted)]">Scenario controls are disabled in REPLAY. Start the local bridge with a QNX target, or switch on the server target above.</p>}
      {scenario && <p key={`${scenario.name}-${scenario.state}-${scenario.elapsed_ms}`} className="scenario-tag data-text mt-4 border border-[var(--line)] px-3 py-2 text-[var(--ink-soft)]">SCENARIO · {scenario.name} · {scenario.state} · {scenario.elapsed_ms} ms</p>}
      {error && <p role="alert" className="mt-4 border-l-2 border-[var(--veto)] pl-3 text-[13px] text-[var(--veto)]">{error}</p>}
    </section>
  );
}
