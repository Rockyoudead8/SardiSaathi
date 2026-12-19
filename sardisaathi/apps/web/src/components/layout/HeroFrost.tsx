'use client';

import { useEffect, useRef } from 'react';

export function HeroFrost() {
  const overlayRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const glow = glowRef.current;
    const hero = overlay?.parentElement;
    if (!overlay || !glow || !hero) return;

    const track = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const { left, top } = hero.getBoundingClientRect();
      glow.style.transform = `translate3d(${event.clientX - left}px, ${event.clientY - top}px, 0)`;
      overlay.dataset.active = 'true';
    };

    const hide = () => { overlay.dataset.active = 'false'; };
    hero.addEventListener('pointermove', track);
    hero.addEventListener('pointerleave', hide);
    hero.addEventListener('pointercancel', hide);
    return () => {
      hero.removeEventListener('pointermove', track);
      hero.removeEventListener('pointerleave', hide);
      hero.removeEventListener('pointercancel', hide);
    };
  }, []);

  return (
    <span ref={overlayRef} className="hero-frost" aria-hidden="true">
      <span ref={glowRef} />
    </span>
  );
}
