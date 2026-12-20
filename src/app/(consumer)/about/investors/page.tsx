import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';

export const metadata: Metadata = {
  title: 'Investor Relations',
  description: 'HEROINE Motor Corp Investor Relations & Corporate Governance.',
};

export default function InvestorsPage() {
  return (
    <div className="py-space-2xl bg-deep-black">
      <Container className="max-w-4xl space-y-6">
        <span className="font-badge-pill text-badge-pill text-secondary uppercase">
          Corporate Governance
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase">Investor Relations</h1>
        <p className="text-telemetry-muted leading-relaxed">
          Quarterly disclosures to be published as verified; Odisha network verification status is
          tracked transparently and physical locations are listed only after documentary
          confirmation. Corporate filings will be published in this portal (placeholder).
        </p>
        <Link href="/newsroom" className="inline-block text-sm font-label-data uppercase text-primary hover:underline">
          View Latest Corporate Dispatches →
        </Link>
      </Container>
    </div>
  );
}
