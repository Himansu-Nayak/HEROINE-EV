import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HEROINE Pulse S — Flagship Electric Supersport',
  description:
    'Explore the HEROINE Pulse S: 165 km IDC range, 3.94 kWh dual removable HyperDrive™ pack, 11.5 kW mid-drive motor, 148 Nm wheel torque and 105 km/h top speed.',
  alternates: { canonical: '/vehicles/pulse-s' },
};

export default function PulseSLayout({ children }: { children: React.ReactNode }) {
  return children;
}
