import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HEROINE-EV Academy — Electric Mobility Knowledge Centre',
  description:
    'Explore EV terminology, ownership guides, safety explainers and Odisha electric mobility learning resources from HEROINE-EV.',
  alternates: { canonical: '/academy' },
};

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
