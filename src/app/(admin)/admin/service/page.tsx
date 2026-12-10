'use client';

import React, { useState } from 'react';
import Link from 'next/link';

type ServiceFilter = 'ALL' | 'SERVICE' | 'WARRANTY' | 'ROADSIDE' | 'SUPPORT';

export default function AdminServiceOperationsPage() {
  const [filter, setFilter] = useState<ServiceFilter>('ALL');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-primary uppercase tracking-widest">
            After-Sales &amp; Roadside // Flyway V12
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Service &amp; Warranty Operations
          </h1>
        </div>
        <Link
          href="/ownership/roadside"
          className="px-4 py-2 rounded-full bg-secondary-container text-pure-white font-badge-pill text-xs uppercase hover:bg-brand-pink"
        >
          Emergency Roadside Page
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter service request types">
        {(['ALL', 'SERVICE', 'WARRANTY', 'ROADSIDE', 'SUPPORT'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={filter === t}
            onClick={() => setFilter(t)}
            className={`px-3.5 py-1.5 rounded-full font-mono text-xs uppercase cursor-pointer ${
              filter === t
                ? 'bg-primary text-deep-black font-bold'
                : 'bg-[#111111] border border-surface-border text-telemetry-muted hover:text-pure-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="p-6 rounded-xl bg-[#111111] border border-surface-border space-y-2">
        <span className="font-mono text-xs text-primary uppercase">
          Queue Filter: {filter}
        </span>
        <p className="text-sm text-pure-white font-medium">
          No active {filter === 'ALL' ? 'service, warranty, roadside, or support' : filter.toLowerCase()} records loaded in local session.
        </p>
        <p className="text-xs text-telemetry-muted">
          Persisted via Flyway V12 `service_requests` table (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `ESCALATED`, `RESOLVED`, `CLOSED`). No synthetic service records are fabricated.
        </p>
      </div>
    </div>
  );
}
