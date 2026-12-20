import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reserve a HEROINE-EV — Odisha Reservation Hold',
  description:
    'Configure a HEROINE-EV model and submit a reservation hold request. Reservation submission is logged through the live API with pricing and delivery terms confirmed by the Odisha team.',
  alternates: { canonical: '/reserve' },
};

export default function ReserveLayout({ children }: { children: React.ReactNode }) {
  return children;
}
