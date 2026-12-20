import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Careers — Build Electric Mobility for Odisha',
  description:
    'Explore open roles and register interest in engineering, firmware, industrial design, battery and charging network operations with HEROINE-EV in Odisha.',
  alternates: { canonical: '/careers' },
};

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
