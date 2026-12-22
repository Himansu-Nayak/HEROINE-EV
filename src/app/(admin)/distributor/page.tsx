'use client';

import React, { useEffect, useState } from 'react';
import { erpApi, formatPaiseToInr, type DistributorView } from '@/lib/api/endpoints/erp';

export default function DistributorPortalPage() {
  const [dist, setDist] = useState<DistributorView | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    erpApi
      .getMyDistributor()
      .then(setDist)
      .catch((err) => setError(err instanceof Error ? err.message : 'No distributor territory assigned to your account.'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
          Distributor Portal // Territory-Scoped Access
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase mt-1">
          Odisha Distributor Territory Console
        </h1>
      </div>

      {error ? (
        <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border text-sm text-telemetry-muted">
          {error}
        </div>
      ) : dist ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Distributor</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{dist.name}</div>
            <p className="text-xs font-mono text-primary mt-1">{dist.code}</p>
          </div>
          <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Assigned Territory</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{dist.territoryState}</div>
            <p className="text-xs text-telemetry-muted mt-1">{dist.territoryDistricts}</p>
          </div>
          <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Authorized Credit Limit</span>
            <div className="font-headline-sm text-lg text-primary mt-1">{formatPaiseToInr(dist.creditLimitPaise)}</div>
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border text-sm text-telemetry-muted">
          Loading assigned distributor territory...
        </div>
      )}
    </div>
  );
}
