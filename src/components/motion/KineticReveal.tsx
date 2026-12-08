'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMotion } from '@/components/motion/MotionProvider';

export type KineticRevealFamily =
  | 'ignition'
  | 'torque'
  | 'precision'
  | 'regeneration'
  | 'trajectory';

interface KineticRevealProps {
  children: React.ReactNode;
  family?: KineticRevealFamily;
  delayMs?: number;
  className?: string;
}

/**
 * Progressive-enhancement KML reveal.
 * Content is always visible by default (SSR & no-JS safe) and animates cleanly
 * when hydrated, visible in viewport, and motion is enabled.
 */
export function KineticReveal({
  children,
  family = 'precision',
  delayMs = 0,
  className = '',
}: KineticRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { isMotionDisabled } = useMotion();
  const [state, setState] = useState<'visible' | 'pending' | 'entering'>('visible');

  useEffect(() => {
    if (isMotionDisabled) return;

    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const rect = el.getBoundingClientRect();
    // Elements already in the initial viewport stay visible immediately without flicker
    if (rect.top < window.innerHeight * 0.92) return;

    let timer: number | undefined;
    const raf = requestAnimationFrame(() => setState('pending'));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('entering');
            observer.disconnect();
            timer = window.setTimeout(() => {
              setState('visible');
            }, 720 + delayMs);
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [delayMs, isMotionDisabled]);

  return (
    <div
      ref={ref}
      data-kml-state={isMotionDisabled ? 'visible' : state}
      style={state === 'entering' && delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className={`kml-reveal kml-reveal--${family} ${className}`}
    >
      {children}
    </div>
  );
}
