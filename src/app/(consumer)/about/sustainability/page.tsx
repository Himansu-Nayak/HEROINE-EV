import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';

export const metadata: Metadata = {
  title: 'Sustainability & Circular Charter',
  description: 'HEROINE-EV Lifecycle Carbon Disclosures and Circular Aluminum Charter.',
};

export default function SustainabilityPage() {
  return (
    <div className="py-space-2xl bg-deep-black">
      <Container className="max-w-4xl space-y-6">
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          ESG // Circular Mobility
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase">
          Sustainability &amp; Circular Aluminum Charter
        </h1>
        <p className="text-telemetry-muted leading-relaxed">
          HEROINE-EV prioritizes modular repairable HyperDrive™ cells, second-life stationary
          energy storage, and recycled structural alloy framing.
        </p>
        <Link href="/about" className="inline-block text-sm font-label-data uppercase text-primary hover:underline">
          ← Back to Corporate Ecosystem
        </Link>
      </Container>
    </div>
  );
}
