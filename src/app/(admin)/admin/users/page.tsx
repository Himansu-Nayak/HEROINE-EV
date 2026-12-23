'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAdminRoles,
  fetchAdminUserAudit,
  fetchAdminUsers,
  inviteAdminUser,
  resendAdminInvitation,
  revokeAdminUserSessions,
  updateAdminUserRoles,
  updateAdminUserStatus,
  type AuditLogView,
  type RoleView,
} from '@/lib/api/endpoints/admin';
import type { AuthUserView } from '@/lib/api/endpoints/auth';
import { ApiClientError } from '@/lib/api/errors';
import { useAuth } from '@/components/auth/AuthContext';

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'INVITED', 'PENDING_VERIFICATION', 'SUSPENDED', 'DISABLED'];
const PAGE_SIZE = 15;

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AuthUserView[]>([]);
  const [roles, setRoles] = useState<RoleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    email: string;
    nextStatus: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  } | null>(null);

  // Invite user form state
  const [showInvite, setShowInvite] = useState(false);
  const [invFirst, setInvFirst] = useState('');
  const [invLast, setInvLast] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invPhone, setInvPhone] = useState('');
  const [invRoles, setInvRoles] = useState<string[]>(['STAFF']);
  const [invDealerId, setInvDealerId] = useState('');
  const [invDistributorId, setInvDistributorId] = useState('');
  const [invSubmitting, setInvSubmitting] = useState(false);

  // Edit roles modal state
  const [editingRolesUser, setEditingRolesUser] = useState<AuthUserView | null>(null);
  const [editRoleSelection, setEditRoleSelection] = useState<string[]>([]);

  // Audit drawer state
  const [auditTarget, setAuditTarget] = useState<AuthUserView | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogView[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [userList, roleList] = await Promise.all([fetchAdminUsers(), fetchAdminRoles()]);
      setUsers(userList);
      setRoles(roleList);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load user directory.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminUsers(), fetchAdminRoles()])
      .then(([userList, roleList]) => {
        if (!active) return;
        setUsers(userList);
        setRoles(roleList);
        setError('');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError ? err.message : 'Unable to load user directory.'
        );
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
      if (roleFilter !== 'ALL' && !u.roles.includes(roleFilter)) return false;
      if (!q) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roles.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [users, query, statusFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedUsers = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page, totalPages]);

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
      setStatusMessage(`Account ${email} updated to ${updated.status}.`);
      setConfirmAction(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update user status.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (invSubmitting) return;
    setError('');
    setStatusMessage('');
    if (!invFirst.trim() || !invLast.trim() || !invEmail.trim() || invRoles.length === 0) {
      setError('First name, last name, email, and at least one role are required.');
      return;
    }
    setInvSubmitting(true);
    try {
      const created = await inviteAdminUser({
        firstName: invFirst.trim(),
        lastName: invLast.trim(),
        email: invEmail.trim(),
        phone: invPhone.trim() || undefined,
        roleCodes: invRoles,
        dealerId: invDealerId.trim() || undefined,
        distributorId: invDistributorId.trim() || undefined,
      });
      setUsers((prev) => [created, ...prev]);
      setStatusMessage(`Invitation email queued for ${created.email}.`);
      setShowInvite(false);
      setInvFirst('');
      setInvLast('');
      setInvEmail('');
      setInvPhone('');
      setInvDealerId('');
      setInvDistributorId('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to send invitation.');
    } finally {
      setInvSubmitting(false);
    }
  }

  async function handleSaveRoles() {
    if (!editingRolesUser || editRoleSelection.length === 0) return;
    setBusyId(editingRolesUser.id);
    setError('');
    setStatusMessage('');
    try {
      const updated = await updateAdminUserRoles(editingRolesUser.id, {
        roleCodes: editRoleSelection,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setStatusMessage(`Updated roles for ${updated.email}. Active sessions were revoked.`);
      setEditingRolesUser(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update roles.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleResendInvite(u: AuthUserView) {
    setBusyId(u.id);
    setError('');
    setStatusMessage('');
    try {
      await resendAdminInvitation(u.id);
      setStatusMessage(`Fresh single-use invitation sent to ${u.email}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to resend invitation.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevokeSessions(u: AuthUserView) {
    setBusyId(u.id);
    setError('');
    setStatusMessage('');
    try {
      await revokeAdminUserSessions(u.id);
      setStatusMessage(`All active sessions revoked for ${u.email}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to revoke sessions.');
    } finally {
      setBusyId(null);
    }
  }

  async function openAudit(u: AuthUserView) {
    setAuditTarget(u);
    setAuditLoading(true);
    try {
      const logs = await fetchAdminUserAudit(u.id);
      setAuditLogs(logs);
    } catch {
      setAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  }

  function toggleRoleInList(code: string, list: string[], setter: (next: string[]) => void) {
    setter(list.includes(code) ? list.filter((r) => r !== code) : [...list, code]);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[10px] text-primary uppercase tracking-widest">
            Platform Identity // RBAC Administration
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">Users &amp; Accounts</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInvite((v) => !v)}
            className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase cursor-pointer"
          >
            {showInvite ? 'Close Invite Form' : '+ Invite User'}
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {showInvite && (
        <form
          onSubmit={handleInviteSubmit}
          className="p-6 rounded-2xl bg-[#111111] border border-primary/40 space-y-4"
        >
          <h2 className="font-headline-sm text-pure-white uppercase">Invite Staff or Partner User</h2>
          <p className="text-xs text-telemetry-muted">
            Creates an INVITED account and sends a single-use 24-hour password-setup link via Resend.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="First Name *"
              value={invFirst}
              onChange={(e) => setInvFirst(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Last Name *"
              value={invLast}
              onChange={(e) => setInvLast(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="email"
              placeholder="Email Address *"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="tel"
              placeholder="Phone (optional)"
              value={invPhone}
              onChange={(e) => setInvPhone(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted block">
              Assign Roles *
            </span>
            <div className="flex flex-wrap gap-2">
              {roles.map((r) => {
                const active = invRoles.includes(r.code);
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => toggleRoleInList(r.code, invRoles, setInvRoles)}
                    className={`px-3 py-1 rounded-full font-mono text-[11px] border cursor-pointer ${
                      active
                        ? 'bg-[#16A66A]/20 border-[#16A66A] text-[#16A66A]'
                        : 'bg-[#0E0E0E] border-surface-border text-telemetry-muted hover:text-pure-white'
                    }`}
                  >
                    {r.code}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Linked Dealer UUID (optional for DEALER_ADMIN)"
              value={invDealerId}
              onChange={(e) => setInvDealerId(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary font-mono"
            />
            <input
              type="text"
              placeholder="Linked Distributor UUID (optional for DISTRIBUTOR)"
              value={invDistributorId}
              onChange={(e) => setInvDistributorId(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary font-mono"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowInvite(false)}
              className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-telemetry-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={invSubmitting}
              className="px-5 py-2 rounded-full bg-primary text-deep-black text-xs font-badge-pill uppercase cursor-pointer disabled:opacity-50"
            >
              {invSubmitting ? 'Sending Invite...' : 'Create & Send Invitation'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col lg:flex-row gap-3">
        <input
          type="search"
          aria-label="Search users by name, email, or role"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, or role..."
          className="flex-1 px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-sm text-pure-white placeholder-telemetry-muted outline-none focus:border-primary"
        />
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        >
          <option value="ALL">ALL ROLES</option>
          {roles.map((r) => (
            <option key={r.code} value={r.code}>
              {r.code}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter users by status">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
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

      {editingRolesUser && (
        <div className="p-5 rounded-2xl bg-[#111111] border border-primary/50 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-pure-white">
              Edit Roles for <span className="font-mono text-primary">{editingRolesUser.email}</span>
            </h2>
            <button
              type="button"
              onClick={() => setEditingRolesUser(null)}
              className="text-xs text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => {
              const active = editRoleSelection.includes(r.code);
              return (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => toggleRoleInList(r.code, editRoleSelection, setEditRoleSelection)}
                  className={`px-3 py-1 rounded-full font-mono text-[11px] border cursor-pointer ${
                    active
                      ? 'bg-[#16A66A]/20 border-[#16A66A] text-[#16A66A]'
                      : 'bg-[#0E0E0E] border-surface-border text-telemetry-muted'
                  }`}
                >
                  {r.code}
                </button>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingRolesUser(null)}
              className="px-4 py-1.5 rounded-full border border-surface-border text-xs text-telemetry-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busyId === editingRolesUser.id || editRoleSelection.length === 0}
              onClick={() => void handleSaveRoles()}
              className="px-4 py-1.5 rounded-full bg-primary text-deep-black text-xs font-badge-pill uppercase cursor-pointer disabled:opacity-50"
            >
              Save Roles
            </button>
          </div>
        </div>
      )}

      {auditTarget && (
        <div className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-pure-white">
              Audit History — <span className="font-mono text-primary">{auditTarget.email}</span>
            </h2>
            <button
              type="button"
              onClick={() => setAuditTarget(null)}
              className="text-xs text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Close
            </button>
          </div>
          {auditLoading ? (
            <p className="text-xs text-telemetry-muted">Loading audit events...</p>
          ) : auditLogs.length === 0 ? (
            <p className="text-xs text-telemetry-muted">No audit events recorded for this user.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {auditLogs.map((log) => (
                <li key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-surface-border/50 pb-1.5">
                  <span className="font-mono text-pure-white">{log.action}</span>
                  <span className="text-telemetry-muted">{log.summary}</span>
                  <span className="font-mono text-telemetry-muted">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading user accounts...</div>
        ) : pagedUsers.length === 0 ? (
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
                {pagedUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-surface-container-lowest">
                      <td className="px-4 py-3">
                        <span className="block font-medium text-pure-white">
                          {u.firstName} {u.lastName}
                          {isSelf && (
                            <span className="ml-2 text-[10px] font-mono text-[#16A66A]">(you)</span>
                          )}
                          {u.demo && (
                            <span className="ml-2 text-[10px] font-mono text-amber-300">[DEMO]</span>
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
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRolesUser(u);
                              setEditRoleSelection(u.roles);
                            }}
                            className="px-2.5 py-1 rounded-full border border-surface-border text-pure-white hover:border-primary font-badge-pill text-[10px] uppercase cursor-pointer"
                          >
                            Roles
                          </button>
                          {u.status === 'INVITED' && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => void handleResendInvite(u)}
                              className="px-2.5 py-1 rounded-full border border-primary/50 text-primary font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                            >
                              Resend Invite
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => void handleRevokeSessions(u)}
                            className="px-2.5 py-1 rounded-full border border-surface-border text-telemetry-muted hover:text-pure-white font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                          >
                            Revoke
                          </button>
                          <button
                            type="button"
                            onClick={() => void openAudit(u)}
                            className="px-2.5 py-1 rounded-full border border-surface-border text-telemetry-muted hover:text-pure-white font-badge-pill text-[10px] uppercase cursor-pointer"
                          >
                            Audit
                          </button>
                          {!isSelf && u.status !== 'ACTIVE' && (
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => applyStatusUpdate(u.id, u.email, 'ACTIVE')}
                              className="px-2.5 py-1 rounded-full border border-primary/50 text-primary font-badge-pill text-[10px] uppercase cursor-pointer disabled:opacity-50"
                            >
                              Activate
                            </button>
                          )}
                          {!isSelf && u.status !== 'SUSPENDED' && (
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
                          {!isSelf && u.status !== 'DISABLED' && (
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-surface-border text-xs text-telemetry-muted">
            <span>
              Page {page} of {totalPages} ({filtered.length} users)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-full border border-surface-border disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-full border border-surface-border disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
