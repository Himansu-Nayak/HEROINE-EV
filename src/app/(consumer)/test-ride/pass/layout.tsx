import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Digital Test Ride Pass — HEROINE-EV',
  description:
    'Look up a HEROINE-EV test ride request with your pass code to view its current status and booking reference.',
  alternates: { canonical: '/test-ride/pass' },
};

export default function TestRidePassLayout({ children }: { children: React.ReactNode }) {
  return children;
}
