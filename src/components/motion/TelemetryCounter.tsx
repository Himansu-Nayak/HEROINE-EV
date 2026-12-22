'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useMotion } from '@/components/motion/MotionProvider';

interface TelemetryCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  formatter?: (n: number) => string;
  className?: string;
}

/**
 * Smooth numeric telemetry transition driven by genuine application data.
 * Renders the exact target value immediately on SSR and when motion is disabled.
 */
export function TelemetryCounter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 420,
  formatter,
  className = '',
}: TelemetryCounterProps) {
  const { isMotionDisabled } = useMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;

    if (isMotionDisabled || startVal === value) {
      const raf = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Snap-settle cubic-out matching KML Telemetry easing
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (value - startVal) * eased;
      setDisplay(current);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, isMotionDisabled]);

  const formatted = formatter
    ? formatter(Number(display.toFixed(decimals)))
    : `${prefix}${display.toFixed(decimals)}${suffix}`;

  return <span className={className}>{formatted}</span>;
}
