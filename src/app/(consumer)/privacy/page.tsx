import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';

export const metadata: Metadata = {
  title: 'Privacy Policy (Placeholder)',
  description: 'HEROINE-EV Privacy Policy & Rider Telemetry Data Sovereignty Charter.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="py-space-2xl bg-deep-black">
      <Container className="max-w-4xl space-y-6">
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Legal Placeholder // Draft Document
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase">Privacy Policy</h1>
        <p className="text-sm text-telemetry-muted leading-relaxed">
          Placeholder legal notice for the HEROINE-EV prototype web application. Final statutory
          privacy disclosures, data protection officer contact details, and regional compliance
          clauses are to be confirmed prior to commercial launch.
        </p>
        <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-3 text-sm text-on-surface-variant">
          <h2 className="font-headline-sm text-pure-white">Telemetry Data Minimization</h2>
          <p>
            Prototype test-ride, service, and support forms validate inputs client-side and via
            Next.js route handlers without transmitting data to third-party trackers.
          </p>
        </div>
        <Link href="/" className="inline-block text-sm font-label-data uppercase text-primary hover:underline">
          ← Return to Flagship
        </Link>
      </Container>
    </div>
  );
}
