'use client';

import React from 'react';
import { KineticReveal, type KineticRevealFamily } from '@/components/motion/KineticReveal';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  family?: KineticRevealFamily;
}

export function Reveal({ children, className = '', delayMs = 0, family = 'precision' }: RevealProps) {
  return (
    <KineticReveal family={family} delayMs={delayMs} className={className}>
      {children}
    </KineticReveal>
  );
}
