'use client';

import React from 'react';
import { useAuth } from '@/components/auth/AuthContext';

export default function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
          RBAC &amp; Governance
        </span>
        <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
          Operations Settings &amp; Permissions
        </h1>
      </div>

      <div className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-2 text-xs">
        <h2 className="font-headline-sm text-pure-white uppercase">Active Operator Session</h2>
        <p className="text-telemetry-muted">Email: <span className="font-mono text-pure-white">{user?.email}</span></p>
        <p className="text-telemetry-muted">Roles: <span className="font-mono text-[#16A66A]">{user?.roles?.join(', ')}</span></p>
      </div>

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-border">
          <h2 className="font-headline-sm text-pure-white uppercase">Backend Role-Based Access Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
              <tr>
                <th className="px-4 py-3">Capability</th>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">DEALER_ADMIN</th>
                <th className="px-4 py-3">ADMIN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {[
                ['View / Update CRM Leads & Notes', 'Denied (403)', 'Allowed', 'Allowed'],
                ['Manage Test Rides & Reservations', 'Own Only', 'Allowed', 'Allowed'],
                ['Create / Edit / Deactivate Dealers', 'Denied (403)', 'Read Only', 'Allowed'],
                ['Expire Overdue Reservation Holds', 'Denied (403)', 'Denied (403)', 'Allowed'],
                ['Audit Logs & Notification Retries', 'Denied (403)', 'Denied (403)', 'Allowed'],
              ].map(([cap, c, d, a]) => (
                <tr key={cap}>
                  <td className="px-4 py-3 text-pure-white">{cap}</td>
                  <td className="px-4 py-3 text-red-300 font-mono">{c}</td>
                  <td className="px-4 py-3 text-telemetry-muted font-mono">{d}</td>
                  <td className="px-4 py-3 text-[#16A66A] font-mono">{a}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
