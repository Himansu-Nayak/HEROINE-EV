import React from 'react';
import Link from 'next/link';

export default function AccountBookingsPage() {
  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Aura Portal // Orders &amp; Rides
        </span>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
          Orders &amp; Test Rides
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <span className="font-badge-pill text-[10px] text-secondary uppercase">
            TEST RIDE PASS
          </span>
          <h2 className="font-headline-sm text-pure-white">45-Minute Dynamic Trial (#APX-GT-772)</h2>
          <p className="text-sm text-telemetry-muted">
            Manage or reschedule your scheduled studio or doorstep test ride.
          </p>
          <Link
            href="/test-ride/pass"
            className="inline-block px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
          >
            Open Digital Pass
          </Link>
        </div>

        <div className="p-space-lg rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <span className="font-badge-pill text-[10px] text-primary uppercase">
            VEHICLE ALLOCATION
          </span>
          <h2 className="font-headline-sm text-pure-white">Configure a New Chassis</h2>
          <p className="text-sm text-telemetry-muted">
            Select Pulse S, Apex GT, or Veloce Urban in the prototype reservation builder.
          </p>
          <Link
            href="/reserve"
            className="inline-block px-5 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-badge-pill uppercase"
          >
            Reserve Chassis
          </Link>
        </div>
      </div>
    </div>
  );
}
