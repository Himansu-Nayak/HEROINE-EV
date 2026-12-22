'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  fetchAdminLeadsPaged,
  type LeadAdminView,
  type PageResponse,
} from '@/lib/api/endpoints/admin';

const STATUS_FILTERS = ['', 'NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CONVERTED', 'LOST', 'CLOSED'];

export default function AdminCrmLeadsPage() {
  const [data, setData] = useState<PageResponse<LeadAdminView> | null>(null);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(0);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    fetchAdminLeadsPaged({ status, q: debouncedQ, page, size: 15 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load CRM leads.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, debouncedQ, page]);

  return (
    <div className="space-y-5">
      <div>
        <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
          CRM Pipeline
        </span>
        <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
          Customer Leads
        </h1>
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-col lg:flex-row gap-3 justify-between">
        <input
          type="search"
          aria-label="Search leads by name, email, topic, or city"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search name, email, topic, or city..."
          className="flex-1 px-4 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white outline-none focus:border-[#16A66A]"
        />
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s || 'ALL'}
              type="button"
              onClick={() => {
                setStatus(s);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
                status === s
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted hover:text-pure-white'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading && !data ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading CRM leads...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-telemetry-muted">
            No leads match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Topic &amp; Source</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.items.map((lead) => (
                  <tr key={lead.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3">
                      <span className="font-semibold text-pure-white block">{lead.fullName}</span>
                      <span className="text-telemetry-muted font-mono">{lead.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-pure-white block">{lead.topic}</span>
                      <span className="text-telemetry-muted text-[10px] uppercase">{lead.source}</span>
                    </td>
                    <td className="px-4 py-3 text-telemetry-muted">{lead.city || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] font-badge-pill text-[10px] uppercase">
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">{lead.notesCount}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/crm/leads/${lead.id}`}
                        className="px-3 py-1.5 rounded-full border border-surface-border text-pure-white hover:border-[#16A66A] text-[11px] font-badge-pill uppercase"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-surface-border flex items-center justify-between text-xs text-telemetry-muted">
            <span>
              Page {data.page + 1} of {data.totalPages} ({data.totalItems} leads)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 rounded border border-surface-border disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page + 1 >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded border border-surface-border disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
