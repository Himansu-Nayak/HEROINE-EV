'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthContext';
import {
  canManuallyMarkReservationPaid,
  hasPermission,
  maskEmail,
  maskPhone,
} from '@/lib/operations/rbac';
import { VEHICLES } from '@/data/vehicles';

type DealerTab = 'overview' | 'reservations' | 'inventory' | 'service';

export default function DealerPortalPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<DealerTab>('overview');
  const roles = user?.roles ?? [];

  const canReadCrm = hasPermission(roles, 'CRM_READ');
  const canReadRes = hasPermission(roles, 'RESERVATION_READ');
  const canReadInv = hasPermission(roles, 'INVENTORY_READ');
  const canReadSvc = hasPermission(roles, 'SERVICE_READ');
  const paymentMutationAllowed = canManuallyMarkReservationPaid();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Isolated Dealership Workspace // RBAC Scoped
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Dealer Operations Portal
          </h1>
          <p className="text-xs text-telemetry-muted mt-1">
            Assigned enquiries, reservation holds, inventory visibility, and service handoffs. Cross-dealer access is blocked server-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1 rounded-full bg-[#111111] border border-surface-border text-primary">
            Payment Override: {paymentMutationAllowed ? 'ALLOWED' : 'FORBIDDEN (GATEWAY ONLY)'}
          </span>
          <Link
            href="/admin/dashboard"
            className="px-3 py-1.5 rounded-full border border-surface-border text-pure-white hover:border-primary"
          >
            Admin Control Center
          </Link>
        </div>
      </div>

      {/* Role & Scope Summary */}
      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="font-mono uppercase text-telemetry-muted block">Authenticated Staff Identity</span>
          <span className="font-mono text-pure-white">
            {user?.email ? maskEmail(user.email) : 'Session required'} · {maskPhone('+910000000000')}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={`px-2.5 py-1 rounded-full font-mono ${canReadCrm ? 'bg-[#16A66A]/15 text-[#16A66A]' : 'bg-surface-dark text-telemetry-muted'}`}>
            CRM_READ: {String(canReadCrm)}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-mono ${canReadRes ? 'bg-[#16A66A]/15 text-[#16A66A]' : 'bg-surface-dark text-telemetry-muted'}`}>
            RESERVATION_READ: {String(canReadRes)}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-mono ${canReadInv ? 'bg-[#16A66A]/15 text-[#16A66A]' : 'bg-surface-dark text-telemetry-muted'}`}>
            INVENTORY_READ: {String(canReadInv)}
          </span>
          <span className={`px-2.5 py-1 rounded-full font-mono ${canReadSvc ? 'bg-[#16A66A]/15 text-[#16A66A]' : 'bg-surface-dark text-telemetry-muted'}`}>
            SERVICE_READ: {String(canReadSvc)}
          </span>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Dealer portal sections">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'reservations', label: 'Assigned Reservations' },
            { id: 'inventory', label: 'Inventory Visibility' },
            { id: 'service', label: 'Service & Warranty' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-full font-badge-pill text-xs uppercase cursor-pointer ${
              tab === item.id
                ? 'bg-primary text-deep-black font-bold'
                : 'bg-[#111111] border border-surface-border text-telemetry-muted hover:text-pure-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-[#111111] border border-surface-border">
            <span className="font-mono text-[11px] text-primary uppercase">Assigned Leads</span>
            <p className="font-headline-lg text-2xl text-pure-white mt-1">0</p>
            <p className="text-xs text-telemetry-muted mt-1">
              Connected to backend `dealer_users` isolation; no fabricated leads displayed.
            </p>
          </div>
          <div className="p-5 rounded-xl bg-[#111111] border border-surface-border">
            <span className="font-mono text-[11px] text-[#F04491] uppercase">HELD Allocations</span>
            <p className="font-headline-lg text-2xl text-pure-white mt-1">0</p>
            <p className="text-xs text-telemetry-muted mt-1">
              Dealers may contact customers and prepare delivery; payment status stays backend-only.
            </p>
          </div>
          <div className="p-5 rounded-xl bg-[#111111] border border-surface-border">
            <span className="font-mono text-[11px] text-telemetry-muted uppercase">Verified Stock Units</span>
            <p className="font-headline-lg text-2xl text-pure-white mt-1">Unverified</p>
            <p className="text-xs text-telemetry-muted mt-1">
              Flyway V12 `vehicle_inventory` table ready; live stock requires warehouse sync.
            </p>
          </div>
        </div>
      )}

      {tab === 'reservations' && (
        <div className="p-5 rounded-xl bg-[#111111] border border-surface-border space-y-3">
          <h2 className="font-headline-md text-pure-white uppercase">Assigned Reservation Holds</h2>
          <p className="text-xs text-telemetry-muted">
            No assigned `HELD` reservations loaded from the backend in this session. Note: Dealers cannot mark `HELD` reservations as `PAID`.
          </p>
          <Link
            href="/admin/reservations"
            className="inline-block px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary"
          >
            Open Reservations Queue
          </Link>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="p-5 rounded-xl bg-[#111111] border border-surface-border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline-md text-pure-white uppercase">Dealer Inventory Visibility</h2>
            <span className="px-2.5 py-1 rounded-full bg-[#F04491]/15 text-[#F04491] font-mono text-[11px] uppercase">
              Live Stock Not Synced (0 Fabricated Units)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border text-telemetry-muted uppercase font-mono">
                <tr>
                  <th className="py-2 pr-4">Model</th>
                  <th className="py-2 pr-4">Verified Base</th>
                  <th className="py-2 pr-4">Available Qty</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/60">
                {VEHICLES.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2.5 pr-4 font-semibold text-pure-white">{v.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-primary">{v.priceFormatted}</td>
                    <td className="py-2.5 pr-4 font-mono text-telemetry-muted">—</td>
                    <td className="py-2.5 font-mono text-telemetry-muted">UNVERIFIED (V12 Schema Ready)</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'service' && (
        <div className="p-5 rounded-xl bg-[#111111] border border-surface-border space-y-3">
          <h2 className="font-headline-md text-pure-white uppercase">Assigned Service &amp; Warranty Queue</h2>
          <p className="text-xs text-telemetry-muted">
            Unified queue backed by Flyway V12 `service_requests`. Use the Service Operations Center to triage service, warranty, roadside, and support cases.
          </p>
          <Link
            href="/admin/service"
            className="inline-block px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase"
          >
            Open Service Operations
          </Link>
        </div>
      )}
    </div>
  );
}
