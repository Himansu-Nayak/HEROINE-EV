import React from 'react';
import type { Metadata } from 'next';
import { DealerDetailClient } from '@/components/dealers/DealerDetailClient';

export const metadata: Metadata = {
  title: 'HEROINE Studio Indiranagar Flagship',
  description:
    'Visit the Indiranagar Flagship Experience Studio (Demo Location) for Pulse S, Apex GT, and Veloce Urban test rides.',
};

export default function IndiranagarStudioPage() {
  return <DealerDetailClient slug="indiranagar" />;
}
