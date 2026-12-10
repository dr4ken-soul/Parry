'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { StaticImageData } from 'next/image';

export default function BeatImage({ image, alt }: { image: StaticImageData; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      // -1 when the block is below the viewport, 0 centred, +1 above it.
      const progress = Math.max(-1, Math.min(1, (viewport / 2 - (rect.top + rect.height / 2)) / (viewport / 2 + rect.height / 2)));
      node.style.setProperty('--beat-shift', progress.toFixed(4));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} className="beat-parallax">
      <Image src={image} alt={alt} sizes="(max-width: 768px) 100vw, 50vw" className="beat-image aspect-video w-full object-cover" />
    </div>
  );
}
