import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compare HEROINE-EV Models Side by Side',
  description:
    'Compare HEROINE-EV Pulse S, Apex GT and Veloce Urban specifications side by side: range, battery architecture, peak power, torque, top speed, charging and weight.',
  alternates: { canonical: '/vehicles/compare' },
};

export default function VehicleCompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
