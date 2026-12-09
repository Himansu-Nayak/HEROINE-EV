import React from 'react';
import { MotionSignal } from '@/components/motion/MotionSignal';

type BadgeVariant = 'primary' | 'secondary' | 'neutral' | 'live';

export function Badge({
  children,
  variant = 'primary',
  pulse = false,
  className = '',
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  pulse?: boolean;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    primary: 'bg-primary/15 text-primary border border-primary/40',
    secondary: 'bg-secondary-container/30 text-secondary border border-secondary/40',
    neutral: 'bg-surface-dark/90 text-pure-white border border-surface-border',
    live: 'bg-surface-dark/80 backdrop-blur-md text-pure-white border border-surface-border',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-space-sm py-1 rounded-full font-badge-pill text-badge-pill uppercase tracking-widest ${styles[variant]} ${className}`}
    >
      {pulse && <MotionSignal accent="primary" size="sm" />}
      {children}
    </span>
  );
}
