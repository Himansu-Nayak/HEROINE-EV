import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Odisha Network Registry — Verification-Transparent Directory',
  description:
    'Search the HEROINE-EV Odisha network registry by city or PIN code. Physical locations and partner entries appear only when documentary verification is complete.',
  alternates: { canonical: '/dealers' },
};

export default function DealersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
