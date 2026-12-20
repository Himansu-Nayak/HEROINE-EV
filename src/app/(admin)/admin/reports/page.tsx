'use client';

import React, { useEffect, useState } from 'react';
import {
  fetchAdminAuditLogs,
  type AuditLogView,
  type PageResponse,
} from '@/lib/api/endpoints/admin';

const ENTITY_FILTERS = ['', 'CRM_LEAD', 'DEALER', 'TEST_RIDE', 'RESERVATION', 'NOTIFICATION_EVENT'];

export default function AdminReportsPage() {
  const [data, setData] = useState<PageResponse<AuditLogView> | null>(null);
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminAuditLogs({ entityType, page, size: 20 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entityType, page]);

  return (
    <div className="space-y-5">
      <div>
        <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
          Immutable Compliance Trail
        </span>
        <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
          Audit Logs &amp; Reports
        </h1>
      </div>

      {/* Honest metrics: only values supported by API data are shown. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-4 rounded-xl bg-[#111111] border border-surface-border">
          <span className="font-mono text-telemetry-muted uppercase block">
            Audit Events (Current Filter)
          </span>
          <span className="font-headline-sm text-lg text-pure-white mt-1 block">
            {data ? data.totalItems : loading ? 'Loading...' : 'Unavailable'}
          </span>
          <span className="text-[11px] text-telemetry-muted">
            Count reported by the backend audit-log API
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[#111111] border border-surface-border">
          <span className="font-mono text-telemetry-muted uppercase block">
            Orders &amp; Payment Revenue
          </span>
          <span className="font-headline-sm text-lg text-pure-white mt-1 block">
            Not exposed here
          </span>
          <span className="text-[11px] text-telemetry-muted">
            No hardcoded monetary totals; online settlement remains gated until gateway approval
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ENTITY_FILTERS.map((f) => (
          <button
            key={f || 'ALL'}
            type="button"
            onClick={() => { setEntityType(f); setPage(0); }}
            className={`px-3 py-1.5 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
              entityType === f
                ? 'bg-[#16A66A] text-deep-black'
                : 'bg-[#111111] border border-surface-border text-telemetry-muted'
            }`}
          >
            {f || 'All Entities'}
          </button>
        ))}
      </div>

      {error && <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">{error}</div>}

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading && !data ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading audit logs...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-telemetry-muted">No audit entries found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Request ID</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 font-mono text-[#16A66A]">{log.action}</td>
                    <td className="px-4 py-3 text-pure-white">{log.entityType} {log.entityId ? `· ${log.entityId}` : ''}</td>
                    <td className="px-4 py-3 text-telemetry-muted">{log.summary || '—'}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">{log.requestId ? log.requestId.slice(0, 8) : '—'}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
