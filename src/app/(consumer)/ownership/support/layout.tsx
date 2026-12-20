import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Owner Support & Assistance Requests',
  description:
    'Browse HEROINE-EV ownership help topics covering charging, connected features, registration, service and warranty, and raise a support request with the Odisha desk.',
  alternates: { canonical: '/ownership/support' },
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
