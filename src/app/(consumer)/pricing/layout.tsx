import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing & Ownership Plans — Odisha',
  description:
    'Explore indicative HEROINE-EV model pricing, EMI estimates, reservation options and planned ownership offers. Final pricing and incentive eligibility are confirmed before booking.',
  alternates: { canonical: '/pricing' },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
