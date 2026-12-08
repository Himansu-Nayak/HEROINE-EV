'use client';

import React, { useEffect, useState } from 'react';
import { useMotion } from '@/components/motion/MotionProvider';

/**
 * Scroll-progress roadline rail using native CSS animation-timeline: scroll()
 * with a lightweight rAF scroll fallback for browsers without Scroll-Driven Animations.
 */
export function TrajectoryLine() {
  const { isMotionDisabled } = useMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isMotionDisabled) return;
    if (typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()')) {
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isMotionDisabled]);

  if (isMotionDisabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
    >
      <div
        className="kml-trajectory-rail kml-trajectory-rail--native h-full w-full bg-gradient-to-r from-primary via-primary-fixed to-brand-pink"
        style={
          typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()')
            ? undefined
            : { transform: `scaleX(${progress})` }
        }
      />
    </div>
  );
}
