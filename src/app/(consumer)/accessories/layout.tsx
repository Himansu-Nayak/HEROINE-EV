import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Accessories — Planned Range & Compatibility To Be Confirmed',
  description:
    'Browse planned HEROINE-EV accessories including home charging hardware, riding gear, touring storage and connectivity modules. Pricing and compatibility are to be confirmed.',
  alternates: { canonical: '/accessories' },
};

export default function AccessoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
