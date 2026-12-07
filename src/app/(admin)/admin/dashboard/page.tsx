'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  fetchAdminDashboardSummary,
  type DashboardSummaryView,
} from '@/lib/api/endpoints/admin';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Live Operations // PostgreSQL
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            CRM &amp; Operations Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="p-6 rounded-2xl bg-[#111111] border border-surface-border text-sm text-telemetry-muted">
          Loading live operational metrics...
        </div>
      ) : summary ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Leads', value: summary.totalLeads, href: '/admin/crm/leads' },
              { label: 'New Inquiries', value: summary.newLeads, href: '/admin/crm/leads?status=NEW' },
              { label: 'Follow-Up / Qualified', value: summary.followUpLeads + summary.qualifiedLeads, href: '/admin/crm/leads' },
              { label: 'Converted / Lost', value: `${summary.convertedLeads} / ${summary.lostLeads}`, href: '/admin/crm/leads' },
              { label: 'Upcoming Rides', value: summary.upcomingTestRides, href: '/admin/test-rides' },
              { label: 'Held / Confirmed Res.', value: `${summary.heldReservations} / ${summary.confirmedReservations}`, href: '/admin/reservations' },
            ].map((m) => (
              <Link
                key={m.label}
                href={m.href}
                className="p-4 rounded-xl bg-[#111111] border border-surface-border hover:border-[#16A66A] transition-colors"
              >
                <span className="block text-[11px] font-label-data uppercase text-telemetry-muted">
                  {m.label}
                </span>
                <span className="block font-headline-md text-xl text-pure-white mt-1 font-mono">
                  {m.value}
                </span>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link href="/admin/dealers" className="p-4 rounded-xl bg-[#111111] border border-surface-border hover:border-primary">
              <span className="text-xs text-telemetry-muted uppercase">Active Dealers</span>
              <p className="font-headline-md text-pure-white font-mono mt-1">
                {summary.activeDealers} / {summary.totalDealers}
              </p>
            </Link>
            <Link href="/admin/test-rides" className="p-4 rounded-xl bg-[#111111] border border-surface-border hover:border-primary">
              <span className="text-xs text-telemetry-muted uppercase">Completed Test Rides</span>
              <p className="font-headline-md text-pure-white font-mono mt-1">
                {summary.completedTestRides}
              </p>
            </Link>
            <Link href="/admin/notifications" className="p-4 rounded-xl bg-[#111111] border border-surface-border hover:border-primary">
              <span className="text-xs text-telemetry-muted uppercase">Outbox (Pending / Failed)</span>
              <p className="font-headline-md text-pure-white font-mono mt-1">
                {summary.pendingNotifications} / {summary.failedNotifications}
              </p>
            </Link>
          </div>

          <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between">
              <h2 className="font-headline-sm text-pure-white uppercase">Recent Audit Activity</h2>
              <Link href="/admin/reports" className="text-xs font-label-data uppercase text-[#16A66A] hover:underline">
                View Full Trail →
              </Link>
            </div>
            {summary.recentAuditLogs.length === 0 ? (
              <div className="p-6 text-sm text-telemetry-muted">No audit activity recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                    <tr>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Entity</th>
                      <th className="px-4 py-3">Summary</th>
                      <th className="px-4 py-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {summary.recentAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-container-lowest">
                        <td className="px-4 py-3 font-mono text-[#16A66A]">{log.action}</td>
                        <td className="px-4 py-3 text-pure-white">
                          {log.entityType} {log.entityId ? `· ${log.entityId.slice(0, 14)}` : ''}
                        </td>
                        <td className="px-4 py-3 text-telemetry-muted">{log.summary || '—'}</td>
                        <td className="px-4 py-3 font-mono text-telemetry-muted">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
