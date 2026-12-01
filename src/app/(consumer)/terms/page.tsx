import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';

export const metadata: Metadata = {
  title: 'Terms of Service (Placeholder)',
  description: 'HEROINE-EV Terms of Service and Prototype Platform Disclosures.',
};

export default function TermsPage() {
  return (
    <div className="py-space-2xl bg-deep-black">
      <Container className="max-w-4xl space-y-6">
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Legal Placeholder // Terms to be confirmed
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase">Terms of Service</h1>
        <p className="text-sm text-telemetry-muted leading-relaxed">
          Placeholder terms of service for the HEROINE-EV digital ecosystem. Pricing, state
          incentive estimates, dealer locations marked as Demo, and warranty parameters are subject
          to final commercial confirmation.
        </p>
        <Link href="/" className="inline-block text-sm font-label-data uppercase text-primary hover:underline">
          ← Return to Flagship
        </Link>
      </Container>
    </div>
  );
}
