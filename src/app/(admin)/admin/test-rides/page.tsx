'use client';

import React, { useEffect, useState } from 'react';
import {
  fetchAdminTestRidesPaged,
  updateAdminTestRideStatus,
  type PageResponse,
  type TestRideAdminView,
} from '@/lib/api/endpoints/admin';

const STATUSES = ['', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

export default function AdminTestRidesPage() {
  const [data, setData] = useState<PageResponse<TestRideAdminView> | null>(null);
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
    fetchAdminTestRidesPaged({ status, q: debouncedQ, page, size: 15 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load test rides.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, debouncedQ, page]);

  async function handleStatus(id: string, nextStatus: string) {
    setError('');
    try {
      await updateAdminTestRideStatus(id, nextStatus);
      const refreshed = await fetchAdminTestRidesPaged({ status, q: debouncedQ, page, size: 15 });
      setData(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking.');
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
          Fleet &amp; Studio Dispatch
        </span>
        <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
          Test Ride Operations
        </h1>
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-col lg:flex-row gap-3 justify-between">
        <input
          type="search"
          aria-label="Search test rides"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search pass code, rider name, city, or studio..."
          className="flex-1 px-4 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white outline-none focus:border-[#16A66A]"
        />
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s || 'ALL'}
              type="button"
              onClick={() => { setStatus(s); setPage(0); }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
                status === s
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {error && <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">{error}</div>}

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading && !data ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading test ride bookings...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-telemetry-muted">No test ride bookings match the filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Pass Code</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Location &amp; Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.items.map((tr) => (
                  <tr key={tr.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 font-mono text-[#16A66A]">{tr.passCode}</td>
                    <td className="px-4 py-3 text-pure-white">{tr.fullName}</td>
                    <td className="px-4 py-3">
                      <span className="text-pure-white block">{tr.vehicleName}</span>
                      <span className="text-telemetry-muted text-[10px]">{tr.variantName}</span>
                    </td>
                    <td className="px-4 py-3 text-telemetry-muted">
                      <span className="block">{tr.locationName} ({tr.city})</span>
                      <span className="font-mono">{tr.slotDate} · {tr.slotTime}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] font-badge-pill text-[10px] uppercase">
                        {tr.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        aria-label={`Update status for ${tr.passCode}`}
                        value={tr.status}
                        onChange={(e) => handleStatus(tr.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white text-xs"
                      >
                        {STATUSES.filter(Boolean).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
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
