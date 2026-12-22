import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Book a Service Request — Odisha Owner Care',
  description:
    'Submit a HEROINE-EV service request online. Requests route to the Odisha service desk and are assigned once a verified service centre or mobile van covers your district.',
  alternates: { canonical: '/ownership/service/book' },
};

export default function ServiceBookLayout({ children }: { children: React.ReactNode }) {
  return children;
}
