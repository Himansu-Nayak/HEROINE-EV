import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EV Running Cost & Charging Savings Calculator',
  description:
    'Estimate indicative petrol versus electric running costs for the HEROINE Pulse S using editable daily distance, fuel price and home electricity tariff inputs.',
  alternates: { canonical: '/charging/calculator' },
};

export default function ChargingCalculatorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
