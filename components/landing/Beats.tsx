import Image from 'next/image';
import Reveal from '@/components/ui/Reveal';
import readImage from '@/assets/a2-beat-read-gate-capsule.jpg';
import predictImage from '@/assets/a3-beat-predict-trajectory-cone.jpg';
import decideImage from '@/assets/a4-beat-decide-arrow-deflection.jpg';

const beats = [
  { number: '01', title: 'Read', image: readImage, alt: 'Technical plate of a command capsule approaching an inspection gate', body: 'Each command arrives with the joint state. Parry reads both, at the message layer.' },
  { number: '02', title: 'Predict', image: predictImage, alt: 'Technical plate of a trajectory and overshoot cone', body: 'A small learned model estimates the physical outcome: overshoot, collision risk.' },
  { number: '03', title: 'Decide', image: decideImage, alt: 'Technical plate of a command deflected by a curved guard surface', body: 'Pass, reshape, or veto. The verdict and its measured latency go to the console.' },
];

export default function Beats() {
  return (
    <section className="shell py-20 md:py-28" aria-labelledby="beats-title">
      <p className="meta-label">The guard path</p>
      <h2 id="beats-title" className="mt-3 font-[family-name:var(--font-sans)] text-[20px] font-semibold leading-[1.25] md:text-[24px]">Three questions, one gate</h2>
      <div className="mt-12 space-y-16 md:space-y-24">
        {beats.map((beat, index) => (
          <Reveal key={beat.title} className={`beats-reveal grid items-center gap-8 md:grid-cols-2 ${index % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}>
            <figure>
              <div className="panel overflow-hidden">
                <Image src={beat.image} alt={beat.alt} sizes="(max-width: 768px) 100vw, 50vw" className="beat-image aspect-video w-full object-cover" />
              </div>
              <figcaption className="meta-label mt-3">Illustration</figcaption>
            </figure>
            <div className={index % 2 ? 'md:pr-12' : 'md:pl-12'}>
              <span className="font-[family-name:var(--font-mono)] text-[52px] font-medium leading-none text-[var(--surface-3)]">{beat.number}</span>
              <h3 className="mt-4 font-[family-name:var(--font-sans)] text-[28px] font-semibold">{beat.title}</h3>
              <p className="mt-4 max-w-[42ch] text-[16px] leading-[1.6] text-[var(--ink-soft)]">{beat.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
