'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ScenePoster } from './PipelineScene';

const PipelineScene = dynamic(() => import('./PipelineScene'), {
  ssr: false,
  loading: () => <ScenePoster />,
});

export default function PipelineSection() {
  const track = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext('webgl2') && !canvas.getContext('webgl')) setFailed(true);
  }, []);

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting && !document.hidden), { threshold: 0.01 });
    observer.observe(node);
    const onVisibility = () => setActive(!document.hidden && node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = track.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, -rect.top / travel)));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const labels = [
    ['CONTROLLER', 'Joint state + commanded setpoints'],
    ['GATE · /dev/parry', 'predict → decide'],
    ['ACTUATORS', 'Only permitted commands continue'],
  ];
  return (
    <section ref={track} aria-labelledby="pipeline-title" className="relative h-[170vh] border-y border-[var(--line)] md:h-[240vh]">
      <div className="sticky top-14 h-[calc(100dvh-56px)] overflow-hidden">
        <div className="absolute inset-0 z-10">
          {!failed && <PipelineScene progress={progress} active={active} onFailure={() => setFailed(true)} />}
          {failed && <ScenePoster />}
        </div>
        <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(180deg,rgba(10,13,16,.88)_0%,transparent_28%,transparent_70%,rgba(10,13,16,.92)_100%)]" />
        <div className="shell pointer-events-none relative z-30 flex h-full flex-col justify-between py-8">
          <div>
            <p className="meta-label">The interception line</p>
            <h2 id="pipeline-title" className="mt-3 font-[family-name:var(--font-sans)] text-[20px] font-semibold md:text-[24px]">Where Parry sits</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {labels.map(([title, body], index) => {
              const visible = index === 0 ? progress < 0.48 : index === 1 ? progress >= 0.22 && progress < 0.82 : progress >= 0.68;
              return <div key={title} className="border-l border-[var(--line-strong)] pl-3 transition-opacity duration-200" style={{ opacity: visible ? 1 : 0.22 }}><p className="meta-label text-[var(--ink-soft)]">{title}</p><p className="mt-2 text-[13px] text-[var(--ink-muted)]">{body}</p></div>;
            })}
          </div>
          <div className="flex gap-2" aria-hidden="true">{labels.map((_, index) => <span key={index} className="h-0.5 flex-1 bg-[var(--surface-3)]"><span className="block h-full bg-[var(--ink-soft)] transition-[width] duration-200" style={{ width: `${Math.min(100, Math.max(0, progress * 300 - index * 100))}%` }} /></span>)}</div>
        </div>
      </div>
      <div className="shell relative z-30 pb-8">
        <ol className="panel p-5 text-[14px] leading-6 text-[var(--ink-soft)]">
          <li>1. The controller emits a command and the current joint state.</li>
          <li>2. Parry predicts the physical outcome at `/dev/parry`, then passes, limits, or vetoes it.</li>
          <li>3. Only the permitted command reaches the actuator; the verdict and latency go to the console.</li>
        </ol>
      </div>
    </section>
  );
}
