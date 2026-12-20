import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HEROINE-EV Models — Pulse S, Apex GT & Veloce Urban',
  description:
    'Compare the HEROINE-EV electric lineup: Pulse S flagship supersport, Apex GT grand tourer and Veloce Urban city scooter, with published specifications and Odisha pricing guidance.',
  alternates: { canonical: '/vehicles' },
};

export default function VehiclesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
