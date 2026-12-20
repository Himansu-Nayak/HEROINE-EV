import React from 'react';
import Link from 'next/link';

export default function AccountServicePage() {
  return (
    <div className="px-margin-mobile md:px-margin py-space-xl space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill text-primary uppercase">
          Owner Portal // Service Ledger
        </span>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-pure-white uppercase mt-1">
          Service &amp; Telemetry Logs
        </h1>
      </div>

      <div className="rounded-2xl bg-surface-dark border border-surface-border divide-y divide-surface-border">
        {[
          { date: 'OCT 2025', title: 'OTA HEROINE OS 4.2 Core Calibration (Demo Log)', status: 'DEMO RECORD' },
          { date: 'SEP 2025', title: '1,000 km Initial Torque & Brake Inspection (Demo Log)', status: 'COMPLETED' },
        ].map((log) => (
          <div key={log.title} className="p-space-lg flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-xs text-telemetry-muted">{log.date}</span>
              <h2 className="font-headline-sm text-pure-white">{log.title}</h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-primary/15 text-primary font-badge-pill text-[10px] uppercase">
              {log.status}
            </span>
          </div>
        ))}
      </div>

      <Link
        href="/ownership/service/book"
        className="inline-block px-6 py-3 rounded-full bg-primary text-deep-black font-badge-pill text-badge-pill uppercase"
      >
        Book New Service Slot
      </Link>
    </div>
  );
}
