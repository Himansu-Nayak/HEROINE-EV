'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  addAdminLeadNote,
  assignAdminLead,
  fetchAdminLeadDetail,
  fetchAdminStaff,
  updateAdminLeadStatus,
  type LeadDetailView,
  type StaffMemberView,
} from '@/lib/api/endpoints/admin';

const STATUS_OPTIONS = ['NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CONVERTED', 'LOST', 'CLOSED'];
const NOTE_TYPES = ['NOTE', 'CALL', 'EMAIL'];

export default function AdminLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [detail, setDetail] = useState<LeadDetailView | null>(null);
  const [staff, setStaff] = useState<StaffMemberView[]>([]);
  const [noteType, setNoteType] = useState('NOTE');
  const [noteContent, setNoteContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminLeadDetail(id), fetchAdminStaff().catch(() => [])])
      .then(([leadRes, staffList]) => {
        if (!active) return;
        setDetail(leadRes);
        setStaff(staffList);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load lead details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function reload() {
    const res = await fetchAdminLeadDetail(id);
    setDetail(res);
  }

  async function handleStatusChange(nextStatus: string) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await updateAdminLeadStatus(id, nextStatus);
      await reload();
      setNotice(`Lead status updated to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(assigneeUserId: string) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await assignAdminLead(id, assigneeUserId || null);
      await reload();
      setNotice('Lead assignment updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign lead.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteContent.trim() || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await addAdminLeadNote(id, noteType, noteContent.trim());
      setNoteContent('');
      await reload();
      setNotice('Follow-up note recorded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record note.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-telemetry-muted">Loading lead record...</div>;
  }

  if (!detail) {
    return (
      <div className="p-6 rounded-2xl bg-[#111111] border border-red-500/40 space-y-3">
        <p className="text-red-300 text-sm">{error || 'Lead not found.'}</p>
        <Link href="/admin/crm/leads" className="text-xs text-[#16A66A] underline">
          Back to Leads
        </Link>
      </div>
    );
  }

  const { lead, notes } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/crm/leads" className="text-xs font-label-data uppercase text-[#16A66A] hover:underline">
            ← Back to CRM Leads
          </Link>
          <h1 className="font-headline-lg text-2xl text-pure-white uppercase mt-1">{lead.fullName}</h1>
          <p className="text-xs font-mono text-telemetry-muted">{lead.id}</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] font-badge-pill text-xs uppercase">
          Status: {lead.status}
        </span>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="p-3.5 rounded-xl bg-[#16A66A]/15 border border-[#16A66A]/40 text-[#16A66A] text-sm">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3 text-sm">
            <h2 className="font-headline-sm text-pure-white uppercase">Customer &amp; Inquiry Info</h2>
            <div className="space-y-1.5 text-xs">
              <p><span className="text-telemetry-muted">Email:</span> <span className="font-mono">{lead.email}</span></p>
              <p><span className="text-telemetry-muted">Phone:</span> <span className="font-mono">{lead.phone || '—'}</span></p>
              <p><span className="text-telemetry-muted">City:</span> {lead.city || '—'}</p>
              <p><span className="text-telemetry-muted">Topic:</span> {lead.topic}</p>
              <p><span className="text-telemetry-muted">Source:</span> {lead.source}</p>
              <p className="pt-2 text-on-surface-variant border-t border-surface-border">
                {lead.message || 'No message body.'}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-4">
            <div>
              <label htmlFor="lead-status-select" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                Update Pipeline Status
              </label>
              <select
                id="lead-status-select"
                disabled={saving}
                value={lead.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lead-assign-select" className="block text-xs font-label-data uppercase text-telemetry-muted mb-1.5">
                Assigned Staff
              </label>
              <select
                id="lead-assign-select"
                disabled={saving}
                value={lead.assignedToUserId || ''}
                onChange={(e) => handleAssign(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white"
              >
                <option value="">Unassigned</option>
                {staff.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName} ({st.email})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <form onSubmit={handleAddNote} className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3">
            <h2 className="font-headline-sm text-pure-white uppercase">Add Follow-Up Note</h2>
            <div className="flex flex-wrap gap-2">
              {NOTE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNoteType(t)}
                  className={`px-3 py-1 rounded-full text-[11px] font-badge-pill uppercase cursor-pointer ${
                    noteType === t
                      ? 'bg-[#16A66A] text-deep-black'
                      : 'bg-[#0E0E0E] border border-surface-border text-telemetry-muted'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Record call summary, email follow-up, or next step..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#0E0E0E] border border-surface-border text-sm text-pure-white outline-none focus:border-[#16A66A]"
            />
            <button
              type="submit"
              disabled={saving || noteContent.trim().length < 2}
              className="px-5 py-2 rounded-full bg-[#16A66A] text-deep-black font-badge-pill text-xs uppercase disabled:opacity-50 cursor-pointer"
            >
              Save Follow-Up
            </button>
          </form>

          <div className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3">
            <h2 className="font-headline-sm text-pure-white uppercase">Activity Timeline ({notes.length})</h2>
            {notes.length === 0 ? (
              <p className="text-xs text-telemetry-muted">No follow-up notes recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-[#0E0E0E] border border-surface-border text-xs space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-mono text-[#16A66A]">{n.noteType} · {n.authorName}</span>
                      <span className="font-mono text-telemetry-muted">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-pure-white">{n.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
