'use client';

import React from 'react';
import { useMotion } from '@/components/motion/MotionProvider';
import { Icon } from '@/components/ui/Icon';

export function MotionPauseControl({ className = '' }: { className?: string }) {
  const { isPaused, isReducedMotion, togglePaused } = useMotion();

  if (isReducedMotion) {
    return (
      <span
        className={`${className || 'inline-flex'} items-center gap-1.5 px-2.5 py-1 rounded-full border border-surface-border bg-surface-dark text-[10px] font-mono uppercase tracking-wider text-telemetry-muted`}
        title="System reduced-motion preference is active"
      >
        <Icon name="accessibility_new" className="text-[13px] text-primary" />
        <span>Reduced Motion Active</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={togglePaused}
      aria-pressed={isPaused}
      aria-label={isPaused ? 'Resume Motion — Resume ambient telemetry motion' : 'Pause Motion — Pause ambient telemetry motion'}
      className={`${className || 'inline-flex'} items-center gap-1.5 px-3 py-1.5 rounded-full border border-surface-border bg-surface-dark hover:border-primary/60 text-[10px] font-mono uppercase tracking-wider text-on-surface-variant hover:text-pure-white transition-colors cursor-pointer`}
    >
      <Icon
        name={isPaused ? 'play_circle' : 'pause_circle'}
        className={`text-[14px] ${isPaused ? 'text-secondary' : 'text-primary'}`}
      />
      <span>{isPaused ? 'Resume Motion' : 'Pause Motion'}</span>
    </button>
  );
}
