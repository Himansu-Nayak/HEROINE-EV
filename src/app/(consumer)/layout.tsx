import React from 'react';
import { ConsumerHeader } from '@/components/layout/ConsumerHeader';
import { ConsumerFooter } from '@/components/layout/ConsumerFooter';

export default function ConsumerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-deep-black">
      <ConsumerHeader />
      <main className="w-full bg-deep-black flex-1">{children}</main>
      <ConsumerFooter />
    </div>
  );
}
