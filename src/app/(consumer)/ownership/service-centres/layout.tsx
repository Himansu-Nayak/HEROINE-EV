import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Odisha Service Centre Locator — Verified Centres Pending',
  description:
    'Check HEROINE-EV service coverage across Odisha. Digital service requests are open in all 30 districts; physical service centre addresses are published only after verification.',
  alternates: { canonical: '/ownership/service-centres' },
};

export default function ServiceCentresLayout({ children }: { children: React.ReactNode }) {
  return children;
}
