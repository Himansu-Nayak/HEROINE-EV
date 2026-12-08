'use client';

import React from 'react';
import { useMotion } from '@/components/motion/MotionProvider';

export function MotionSignal({
  accent = 'primary',
  size = 'sm',
  label,
}: {
  accent?: 'primary' | 'secondary';
  size?: 'xs' | 'sm';
  label?: string;
}) {
  const { isMotionDisabled } = useMotion();
  const colorClass = accent === 'secondary' ? 'bg-brand-pink' : 'bg-primary';
  const dimClass = size === 'xs' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span className={`relative inline-flex ${dimClass} shrink-0`} aria-hidden={label ? undefined : true}>
      {!isMotionDisabled && (
        <span
          className={`kml-beacon-ring absolute inline-flex h-full w-full rounded-full ${colorClass} opacity-75`}
        />
      )}
      <span className={`relative inline-flex rounded-full ${dimClass} ${colorClass}`} />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
