'use client';

import { ReactNode, useEffect, useRef } from 'react';

export default function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // Entering from below the viewport = scrolling down; from above = scrolling up.
        node.dataset.direction = entry.boundingClientRect.top > 0 ? 'down' : 'up';
        node.dataset.visible = 'true';
      } else {
        node.dataset.visible = 'false';
      }
    }, { threshold: 0.12 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} data-visible="false" data-direction="down" className={`reveal ${className}`}>{children}</div>;
}
