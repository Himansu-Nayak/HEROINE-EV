import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';

export const metadata: Metadata = {
  title: 'Compliance & Certifications',
  description: 'HEROINE-EV homologation targets, battery safety standards, and compliance roadmap.',
  alternates: { canonical: '/compliance' },
};

export default function CompliancePage() {
  return (
    <div className="py-space-2xl bg-deep-black">
      <Container className="max-w-4xl space-y-6">
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Homologation &amp; Safety // Draft Disclosures
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase">
          Compliance &amp; Certifications
        </h1>
        <p className="text-sm text-telemetry-muted leading-relaxed">
          Official homologation certificates, AIS-156 / battery safety dossiers, and regulatory
          filings will be published here upon commercial production sign-off.
        </p>
        <Link href="/academy" className="inline-block text-sm font-label-data uppercase text-primary hover:underline">
          Explore Battery Engineering Academy →
        </Link>
      </Container>
    </div>
  );
}
