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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:font-badge-pill focus:text-badge-pill focus:uppercase focus:text-deep-black"
      >
        Skip to main content
      </a>
      <ConsumerHeader />
      <main id="main-content" tabIndex={-1} className="w-full bg-deep-black flex-1">
        {children}
      </main>
      <ConsumerFooter />
    </div>
  );
}
