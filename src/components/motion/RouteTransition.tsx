'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useMotion } from '@/components/motion/MotionProvider';

/**
 * Progressive, GPU-accelerated route transition wrapper.
 * Never sets opacity: 0 on initial paint and disables animation when
 * reduced motion or motion pause is active.
 */
export function RouteTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isMotionDisabled } = useMotion();

  return (
    <div
      key={isMotionDisabled ? 'static' : pathname}
      data-kml-route-transition={isMotionDisabled ? 'disabled' : 'active'}
      className={isMotionDisabled ? undefined : 'kml-route-enter relative'}
    >
      {!isMotionDisabled && (
        <div
          aria-hidden="true"
          className="kml-route-bar pointer-events-none fixed top-0 left-0 right-0 h-[2px] z-[90] bg-gradient-to-r from-primary via-brand-pink to-primary"
        />
      )}
      {children}
    </div>
  );
}
