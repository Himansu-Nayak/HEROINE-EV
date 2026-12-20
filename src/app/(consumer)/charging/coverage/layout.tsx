import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Odisha 30-District Coverage Matrix',
  description:
    'Digital service coverage across all 30 districts of Odisha — enquiries, reservations, test-ride requests, service requests, and warranty claims, with physical presence shown only after verification.',
  alternates: { canonical: '/charging/coverage' },
};

export default function ChargingCoverageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
