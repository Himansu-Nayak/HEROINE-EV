import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Odisha EV Charging Discovery — Source-Qualified Network',
  description:
    'Explore EV charging discovery across all 30 districts of Odisha. 606 installed stations reported statewide by PIB (16 Dec 2025), with transparent verification states for HEROINE-EV ownership and live uptime.',
  alternates: { canonical: '/charging/locator' },
};

export default function ChargingLocatorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
