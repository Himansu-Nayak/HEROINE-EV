import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Warranty Information & Diagnostic Claim Portal',
  description:
    'Review indicative HEROINE-EV warranty categories and submit a prototype diagnostic claim for battery, motor, connected hardware or chassis. Final warranty terms are confirmed at purchase.',
  alternates: { canonical: '/ownership/warranty' },
};

export default function WarrantyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
