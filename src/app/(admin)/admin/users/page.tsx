'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAdminUsers,
  updateAdminUserStatus,
  type AdminUserView,
} from '@/lib/api/endpoints/admin';
import { useAuth } from '@/components/auth/AuthContext';

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'DISABLED'] as const;

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    email: string;
    nextStatus: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load user accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminUsers()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load user accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (!q) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roles.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [users, query, statusFilter]);

  async function applyStatusUpdate(
    id: string,
    email: string,
    nextStatus: 'ACTIVE' | 'SUSPENDED' | 'DISABLED'
  ) {
    setBusyId(id);
    setError('');
    setStatusMessage('');
    try {
      const updated = await updateAdminUserStatus(id, nextStatus);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      setConfirmAction(null);
      setStatusMessage(
        nextStatus === 'ACTIVE'
          ? `Account ${email} reactivated.`
          : `Account ${email} set to ${nextStatus}; active sessions revoked.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Identity &amp; RBAC // Platform Admin
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Users &amp; Account Status
          </h1>
          <p className="text-xs text-telemetry-muted mt-1">
            Live database-backed accounts. Suspending or disabling an account immediately revokes
            all active server sessions and records an audit trail entry.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          aria-label="Search users by name, email, or role"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, email, or role..."
          className="flex-1 px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-sm text-pure-white placeholder-telemetry-muted outline-none focus:border-primary"
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter users by status">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              aria-pressed={statusFilter === st}
              className={`px-3 py-2 rounded-full font-badge-pill text-[10px] uppercase cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#111111] border border-surface-border text-telemetry-muted hover:text-pure-white'
              }`}
            >
              {st.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div role="status" className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-sm text-primary">
          {statusMessage}
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-sm text-red-300">
          {error}
        </div>
      )}

      {confirmAction && (
        <div
          role="alertdialog"
          aria-label="Confirm account status change"
          className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <p className="text-red-200">
            Set <span className="font-mono text-pure-white">{confirmAction.email}</span> to{' '}
            <span className="font-mono font-bold">{confirmAction.nextStatus}</span>? Active
            sessions for this account will be revoked immediately.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyId === confirmAction.id}
              onClick={() =>
                applyStatusUpdate(confirmAction.id, confirmAction.email, confirmAction.nextStatus)
              }
              className="px-4 py-1.5 rounded-full bg-red-500/25 border border-red-500/60 text-red-100 font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
            >
              {busyId === confirmAction.id ? 'Updating...' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="px-4 py-1.5 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:text-pure-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading user accounts...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-sm text-telemetry-muted">
            {users.length === 0
              ? 'No user accounts returned by the database.'
              : 'No user accounts match the current filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Email Verified</th>
                  <th className="px-4 py-3">Roles</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filtered.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-surface-container-lowest">
                      <td className="px-4 py-3">
                        <span className="block font-medium text-pure-white">
                          {u.firstName} {u.lastName}
                          {isSelf && (
                            <span className="ml-2 text-[10px] font-mono text-[#16A66A]">(you)</span>
                          )}
                        </span>
                        <span className="block font-mono text-telemetry-muted">{u.email}</span>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {u.emailVerified ? (
                          <span className="text-[#16A66A]">VERIFIED</span>
                        ) : (
                          <span className="text-telemetry-muted">UNVERIFIED</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className="px-2 py-0.5 rounded-full bg-surface-dark border border-surface-border font-mono text-[10px] text-pure-white"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-pure-white">{u.status}</td>
                      <td className="px-4 py-3 font-mono text-telemetry-muted">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSelf ? (
                          <span className="text-[10px] text-telemetry-muted uppercase">
                            Self-protected
                          </span>
                        ) : (
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {u.status !== 'ACTIVE' && (
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => applyStatusUpdate(u.id, u.email, 'ACTIVE')}
                                className="px-2.5 py-1 rounded-full border border-primary/50 text-primary font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                              >
                                Activate
                              </button>
                            )}
                            {u.status !== 'SUSPENDED' && (
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirmAction({
                                    id: u.id,
                                    email: u.email,
                                    nextStatus: 'SUSPENDED',
                                  })
                                }
                                className="px-2.5 py-1 rounded-full border border-surface-border text-telemetry-muted hover:border-yellow-400 hover:text-yellow-300 font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                              >
                                Suspend
                              </button>
                            )}
                            {u.status !== 'DISABLED' && (
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirmAction({
                                    id: u.id,
                                    email: u.email,
                                    nextStatus: 'DISABLED',
                                  })
                                }
                                className="px-2.5 py-1 rounded-full border border-surface-border text-telemetry-muted hover:border-red-400 hover:text-red-300 font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                              >
                                Disable
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
