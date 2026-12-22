import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Book a Test Ride Request — Odisha',
  description:
    'Request a HEROINE-EV test ride in any of Odisha’s 30 districts. Choose your model, district, preferred location mode and time window; the team confirms availability after review.',
  alternates: { canonical: '/test-ride/book' },
};

export default function TestRideBookLayout({ children }: { children: React.ReactNode }) {
  return children;
}
