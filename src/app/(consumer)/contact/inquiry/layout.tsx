import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact & Enquiry Desk — Odisha',
  description:
    'Send a vehicle, test ride, reservation, dealership or fleet enquiry to the HEROINE-EV Odisha desk. All submissions are logged through the live enquiry API.',
  alternates: { canonical: '/contact/inquiry' },
};

export default function ContactInquiryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
