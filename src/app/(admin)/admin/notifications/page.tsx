'use client';

import React, { useEffect, useState } from 'react';
import {
  fetchAdminNotificationMetrics,
  fetchAdminNotificationsPaged,
  retryAdminNotification,
  type NotificationEventView,
  type NotificationMetricsResponse,
  type PageResponse,
} from '@/lib/api/endpoints/admin';

const STATUSES = ['', 'PENDING', 'PROCESSING', 'DELIVERED', 'FAILED', 'DEAD_LETTER', 'NOT_CONFIGURED'];
const CHANNELS = ['', 'EMAIL', 'WHATSAPP', 'SMS'];

export default function AdminNotificationsPage() {
  const [data, setData] = useState<PageResponse<NotificationEventView> | null>(null);
  const [metricsRes, setMetricsRes] = useState<NotificationMetricsResponse | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<NotificationEventView | null>(null);
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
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
    Promise.all([
      fetchAdminNotificationsPaged({ status, channel, q: debouncedQ, page, size: 15 }),
      fetchAdminNotificationMetrics().catch(() => null),
    ])
      .then(([res, m]) => {
        if (!active) return;
        setData(res);
        if (m) setMetricsRes(m);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load notification outbox.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, channel, debouncedQ, page]);

  async function handleRetry(id: string) {
    setError('');
    setNotice('');
    try {
      const updated = await retryAdminNotification(id);
      const [refreshed, m] = await Promise.all([
        fetchAdminNotificationsPaged({ status, channel, q: debouncedQ, page, size: 15 }),
        fetchAdminNotificationMetrics().catch(() => null),
      ]);
      setData(refreshed);
      if (m) setMetricsRes(m);
      if (selectedEvent?.id === id) setSelectedEvent(updated);
      setNotice('Notification re-queued in outbox (PENDING).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry notification.');
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
          Notification Infrastructure // Outbox &amp; Workers
        </span>
        <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
          Notification Centre
        </h1>
      </div>

      {metricsRes && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Pending', value: metricsRes.metrics.pendingQueueSize },
              { label: 'Processing', value: metricsRes.metrics.processingQueueSize },
              { label: 'Delivered', value: metricsRes.metrics.totalDelivered },
              { label: 'Failed / Dead', value: metricsRes.metrics.totalFailed },
              { label: 'Not Configured', value: metricsRes.metrics.totalNotConfigured },
            ].map((card) => (
              <div key={card.label} className="p-3.5 rounded-xl bg-[#111111] border border-surface-border">
                <span className="block text-[10px] font-label-data uppercase text-telemetry-muted">{card.label}</span>
                <span className="block font-mono text-lg text-pure-white mt-0.5">{card.value}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-[#111111] border border-surface-border flex flex-wrap items-center gap-3 text-xs">
            <span className="text-telemetry-muted uppercase font-label-data">Provider Adapters:</span>
            {Object.entries(metricsRes.providerConfigured).map(([ch, configured]) => (
              <span
                key={ch}
                className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] border ${
                  configured
                    ? 'bg-[#16A66A]/15 border-[#16A66A]/40 text-[#16A66A]'
                    : 'bg-[#0E0E0E] border-surface-border text-telemetry-muted'
                }`}
              >
                {ch}: {configured ? 'CONFIGURED' : 'NOT_CONFIGURED'}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 rounded-xl bg-[#111111] border border-surface-border space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 justify-between">
          <input
            type="search"
            aria-label="Search notifications"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search event type, entity ID, or recipient..."
            className="flex-1 px-4 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white outline-none focus:border-[#16A66A]"
          />
          <div className="flex flex-wrap gap-1.5">
            {CHANNELS.map((c) => (
              <button
                key={c || 'ALL_CH'}
                type="button"
                onClick={() => { setChannel(c); setPage(0); }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
                  channel === c
                    ? 'bg-[#F04491] text-pure-white'
                    : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted'
                }`}
              >
                {c || 'All Channels'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s || 'ALL'}
              type="button"
              onClick={() => { setStatus(s); setPage(0); }}
              className={`px-3 py-1 rounded-full text-[10px] font-badge-pill uppercase cursor-pointer ${
                status === s
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted'
              }`}
            >
              {s || 'All Statuses'}
            </button>
          ))}
        </div>
      </div>

      {error && <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">{error}</div>}
      {notice && <div role="status" className="p-4 rounded-xl bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] text-sm">{notice}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`${selectedEvent ? 'lg:col-span-8' : 'lg:col-span-12'} rounded-2xl bg-[#111111] border border-surface-border overflow-hidden`}>
          {loading && !data ? (
            <div className="p-6 text-sm text-telemetry-muted">Loading notification outbox...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-telemetry-muted">No notification events found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                  <tr>
                    <th className="px-4 py-3">Event &amp; Channel</th>
                    <th className="px-4 py-3">Entity &amp; Recipient</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Attempts</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {data.items.map((ev) => (
                    <tr key={ev.id} className="hover:bg-surface-container-lowest">
                      <td className="px-4 py-3">
                        <span className="font-mono text-[#16A66A] block">{ev.eventType}</span>
                        <span className="text-[10px] text-telemetry-muted uppercase">{ev.channel}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-pure-white block">{ev.entityType} · {ev.entityId}</span>
                        <span className="text-telemetry-muted font-mono">{ev.recipient}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#0E0E0E] border border-surface-border text-pure-white font-badge-pill text-[10px] uppercase">
                          {ev.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-telemetry-muted">{ev.attemptCount}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className="px-3 py-1 rounded-full border border-surface-border text-pure-white hover:border-[#16A66A] text-[10px] font-badge-pill uppercase cursor-pointer"
                        >
                          Inspect
                        </button>
                        {ev.status !== 'DELIVERED' && ev.status !== 'SENT' && (
                          <button
                            type="button"
                            onClick={() => handleRetry(ev.id)}
                            className="px-3 py-1 rounded-full border border-surface-border text-pure-white hover:border-[#F04491] text-[10px] font-badge-pill uppercase cursor-pointer"
                          >
                            Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && data.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-surface-border flex items-center justify-between text-xs text-telemetry-muted">
              <span>Page {data.page + 1} of {data.totalPages} ({data.totalItems} events)</span>
              <div className="flex gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-3 py-1 rounded border border-surface-border disabled:opacity-40 cursor-pointer">Prev</button>
                <button type="button" disabled={page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded border border-surface-border disabled:opacity-40 cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>

        {selectedEvent && (
          <aside className="lg:col-span-4 p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-pure-white uppercase">Event Details</h2>
              <button type="button" onClick={() => setSelectedEvent(null)} className="text-telemetry-muted hover:text-pure-white cursor-pointer">Close</button>
            </div>
            <div className="space-y-1.5">
              <p><span className="text-telemetry-muted">ID:</span> <span className="font-mono">{selectedEvent.id}</span></p>
              <p><span className="text-telemetry-muted">Type:</span> <span className="font-mono text-[#16A66A]">{selectedEvent.eventType}</span></p>
              <p><span className="text-telemetry-muted">Provider:</span> {selectedEvent.providerName || '—'}</p>
              <p><span className="text-telemetry-muted">Provider Msg ID:</span> <span className="font-mono">{selectedEvent.providerMessageId || '—'}</span></p>
              <p><span className="text-telemetry-muted">Last Attempt:</span> {selectedEvent.lastAttemptAt ? new Date(selectedEvent.lastAttemptAt).toLocaleString() : '—'}</p>
              <p><span className="text-telemetry-muted">Next Retry:</span> {selectedEvent.nextRetryAt ? new Date(selectedEvent.nextRetryAt).toLocaleString() : '—'}</p>
              {selectedEvent.failureReason && (
                <p className="text-red-300"><span className="text-telemetry-muted">Failure:</span> {selectedEvent.failureReason}</p>
              )}
            </div>
            <pre className="p-3 rounded-xl bg-[#0E0E0E] border border-surface-border font-mono text-[11px] overflow-x-auto text-telemetry-muted">
              {selectedEvent.payloadJson}
            </pre>
          </aside>
        )}
      </div>
    </div>
  );
}
