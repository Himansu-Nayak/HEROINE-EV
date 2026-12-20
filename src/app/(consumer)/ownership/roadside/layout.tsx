import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Roadside Assistance Request — Prototype Dispatch',
  description:
    'Raise a roadside assistance request for a HEROINE-EV vehicle. Requests are logged as prototype dispatches and confirmed by the Odisha support desk where service coverage is available.',
  alternates: { canonical: '/ownership/roadside' },
};

export default function RoadsideLayout({ children }: { children: React.ReactNode }) {
  return children;
}
