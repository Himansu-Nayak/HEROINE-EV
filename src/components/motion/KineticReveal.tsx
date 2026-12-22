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
  immediate?: boolean;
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
  immediate = false,
  className = '',
}: KineticRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { isMotionDisabled } = useMotion();
  const [state, setState] = useState<'visible' | 'pending' | 'entering'>('visible');

  useEffect(() => {
    if (isMotionDisabled) return;

    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const inInitialViewport = rect.top < window.innerHeight * 0.92;

    if (inInitialViewport && !immediate) {
      return;
    }

    if (inInitialViewport && immediate) {
      const enterRaf = requestAnimationFrame(() => setState('entering'));
      const doneTimer = window.setTimeout(() => setState('visible'), 760 + delayMs);
      return () => {
        cancelAnimationFrame(enterRaf);
        window.clearTimeout(doneTimer);
      };
    }

    if (typeof IntersectionObserver === 'undefined') return;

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
            }, 760 + delayMs);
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
  }, [delayMs, immediate, isMotionDisabled]);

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
