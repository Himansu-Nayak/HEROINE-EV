import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Newsroom & Odisha Network Verification Notes',
  description:
    'Read HEROINE-EV platform updates and source-qualified notes on Odisha EV charging data, verification standards and the 30-district discovery rollout.',
  alternates: { canonical: '/newsroom' },
};

export default function NewsroomLayout({ children }: { children: React.ReactNode }) {
  return children;
}
