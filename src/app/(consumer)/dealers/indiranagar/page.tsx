import React from 'react';
import type { Metadata } from 'next';
import { DealerDetailClient } from '@/components/dealers/DealerDetailClient';

export const metadata: Metadata = {
  title: 'Network Registry Entry — Verification Pending | HEROINE-EV Odisha',
  description:
    'Historic registry route retained for compatibility. HEROINE-EV physical network entries in Odisha are published only after documentary verification; book a test ride or submit an inquiry online.',
  alternates: { canonical: '/dealers/indiranagar' },
  robots: { index: false, follow: true },
};

export default function IndiranagarStudioPage() {
  return <DealerDetailClient slug="indiranagar" />;
}
