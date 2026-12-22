import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { VehicleConfiguratorClient } from '@/components/configurator/VehicleConfiguratorClient';

export const metadata: Metadata = {
  title: 'Vehicle Configurator & Color Studio',
  description:
    'Configure your HEROINE Pulse S, Apex GT, or Veloce Urban with published colorways, accessory options (pricing and compatibility to be confirmed), and allocation hold handoff.',
  alternates: { canonical: '/vehicles/configure' },
};

export default function VehicleConfigurePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] bg-deep-black flex items-center justify-center text-telemetry-muted font-mono text-xs uppercase">
          Loading Configurator Studio...
        </div>
      }
    >
      <VehicleConfiguratorClient />
    </Suspense>
  );
}
