'use client';

import React, { useEffect, useState } from 'react';
import {
  expireOverdueReservations,
  fetchAdminReservationsPaged,
  updateAdminReservationStatus,
  type PageResponse,
  type ReservationAdminView,
} from '@/lib/api/endpoints/admin';

const STATUSES = ['', 'HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED'];

export default function AdminReservationsPage() {
  const [data, setData] = useState<PageResponse<ReservationAdminView> | null>(null);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(0);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    fetchAdminReservationsPaged({ status, q: debouncedQ, page, size: 15 })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load reservations.');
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
    setNotice('');
    try {
      await updateAdminReservationStatus(id, nextStatus);
      const refreshed = await fetchAdminReservationsPaged({ status, q: debouncedQ, page, size: 15 });
      setData(refreshed);
      setNotice(`Reservation updated to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update reservation.');
    }
  }

  async function handleExpireOverdue() {
    setError('');
    setNotice('');
    try {
      const res = await expireOverdueReservations();
      const refreshed = await fetchAdminReservationsPaged({ status, q: debouncedQ, page, size: 15 });
      setData(refreshed);
      setNotice(`Processed overdue holds: ${res.expiredCount} marked EXPIRED.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Only ADMIN can expire overdue holds.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#F04491] uppercase tracking-widest">
            Allocation Holds (Non-Payment)
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Vehicle Reservations
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExpireOverdue}
          className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-[#F04491] cursor-pointer"
        >
          Expire Overdue Holds
        </button>
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-1 rounded-full bg-[#16A66A]/15 text-[#16A66A] font-mono uppercase">
            Order Schema: Flyway V11 Ready
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#F04491]/15 text-[#F04491] font-mono uppercase">
            Payment Gateway: Unconfigured (Owner Selection Required)
          </span>
        </div>
        <span className="text-telemetry-muted font-mono">
          Reconciliation &amp; refund transitions require verified gateway webhooks.
        </span>
      </div>

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border flex flex-col lg:flex-row gap-3 justify-between">
        <input
          type="search"
          aria-label="Search reservations"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search reservation code, customer, or city..."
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
      {notice && <div role="status" className="p-4 rounded-xl bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] text-sm">{notice}</div>}

      <div className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading && !data ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading reservations...</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-telemetry-muted">No reservations match the filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Vehicle &amp; Colorway</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Hold Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.items.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 font-mono text-[#F04491]">{r.reservationCode}</td>
                    <td className="px-4 py-3 text-pure-white">{r.fullName}</td>
                    <td className="px-4 py-3">
                      <span className="text-pure-white block">{r.vehicleName}</span>
                      <span className="text-telemetry-muted text-[10px]">{r.colorwaySlug}</span>
                    </td>
                    <td className="px-4 py-3 text-telemetry-muted">{r.city}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">
                      {r.holdExpiresAt ? new Date(r.holdExpiresAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase">
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        aria-label={`Update status for ${r.reservationCode}`}
                        value={r.status}
                        onChange={(e) => handleStatus(r.id, e.target.value)}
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
