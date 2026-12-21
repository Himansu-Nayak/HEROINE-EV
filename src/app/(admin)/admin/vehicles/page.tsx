'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createAdminVehicle,
  fetchAdminVehicles,
  updateAdminVehicle,
  updateAdminVehicleStatus,
  type AdminVehicleView,
} from '@/lib/api/endpoints/admin';

const EMPTY_FORM = {
  slug: '',
  name: '',
  category: 'Performance',
  tagline: '',
  basePriceInr: '',
  rangeKm: '',
  topSpeedKmh: '',
  sprint040: '',
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<AdminVehicleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<AdminVehicleView | null>(null);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminVehicles();
      setVehicles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminVehicles()
      .then((list) => {
        if (active) setVehicles(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load vehicles.');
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
    return vehicles.filter((v) => {
      if (statusFilter === 'ACTIVE' && !v.active) return false;
      if (statusFilter === 'INACTIVE' && v.active) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.slug.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [vehicles, query, statusFilter]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setStatusMessage('');
    setShowForm(true);
  }

  function openEdit(v: AdminVehicleView) {
    setEditingId(v.id);
    setForm({
      slug: v.slug,
      name: v.name,
      category: v.category,
      tagline: v.tagline,
      basePriceInr: String(v.basePriceInr),
      rangeKm: String(v.rangeKm),
      topSpeedKmh: String(v.topSpeedKmh),
      sprint040: v.sprint040,
    });
    setError('');
    setStatusMessage('');
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setStatusMessage('');

    const basePriceInr = Number(form.basePriceInr);
    const rangeKm = Number(form.rangeKm);
    const topSpeedKmh = Number(form.topSpeedKmh);
    if (!Number.isInteger(basePriceInr) || basePriceInr < 1) {
      setError('Base price (INR) must be a positive whole number.');
      return;
    }
    if (!Number.isInteger(rangeKm) || rangeKm < 1 || !Number.isInteger(topSpeedKmh) || topSpeedKmh < 1) {
      setError('Range and top speed must be positive whole numbers.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateAdminVehicle(editingId, {
          name: form.name.trim(),
          category: form.category.trim(),
          tagline: form.tagline.trim(),
          basePriceInr,
          rangeKm,
          topSpeedKmh,
          sprint040: form.sprint040.trim(),
        });
        setVehicles((prev) => prev.map((v) => (v.id === editingId ? updated : v)));
        setStatusMessage(`Updated vehicle ${updated.name}.`);
      } else {
        const created = await createAdminVehicle({
          slug: form.slug.trim().toLowerCase(),
          name: form.name.trim(),
          category: form.category.trim(),
          tagline: form.tagline.trim(),
          basePriceInr,
          rangeKm,
          topSpeedKmh,
          sprint040: form.sprint040.trim(),
        });
        setVehicles((prev) => [...prev, created].sort((a, b) => a.basePriceInr - b.basePriceInr));
        setStatusMessage(`Created vehicle ${created.name}.`);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save vehicle.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmStatus(v: AdminVehicleView) {
    setError('');
    setStatusMessage('');
    try {
      const updated = await updateAdminVehicleStatus(v.id, !v.active);
      setVehicles((prev) => prev.map((item) => (item.id === v.id ? updated : item)));
      setConfirmToggle(null);
      setStatusMessage(
        `${updated.name} is now ${updated.active ? 'ACTIVE (visible publicly)' : 'INACTIVE (hidden from public catalog)'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update vehicle status.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Catalog Management // PostgreSQL
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Vehicle Catalog
          </h1>
          <p className="text-xs text-telemetry-muted mt-1">
            Authoritative vehicle catalog shared with public listings. Vehicles are never hard-deleted so historical bookings and orders stay intact.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadVehicles}
            disabled={loading}
            className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary disabled:opacity-50 cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-full bg-[#16A66A] text-deep-black text-xs font-badge-pill uppercase cursor-pointer"
          >
            + Add Vehicle
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          aria-label="Search vehicles"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, slug, or category..."
          className="flex-1 px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-sm text-pure-white placeholder-telemetry-muted outline-none focus:border-primary"
        />
        <div className="flex gap-1.5" role="group" aria-label="Filter vehicles by status">
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              aria-pressed={statusFilter === st}
              className={`px-3.5 py-2 rounded-full font-badge-pill text-[10px] uppercase cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#16A66A] text-deep-black'
                  : 'bg-[#111111] border border-surface-border text-telemetry-muted hover:text-pure-white'
              }`}
            >
              {st}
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

      {showForm && (
        <form onSubmit={handleSave} className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-pure-white uppercase">
              {editingId ? 'Edit Vehicle' : 'Create Vehicle'}
            </h2>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingId(null); }}
              className="text-xs text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Slug</span>
              <input
                required
                disabled={Boolean(editingId)}
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="pulse-x"
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white disabled:opacity-50"
              />
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Display Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="HEROINE Pulse X"
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Category</span>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Performance"
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">0–40 km/h</span>
              <input
                required
                value={form.sprint040}
                onChange={(e) => setForm({ ...form, sprint040: e.target.value })}
                placeholder="2.8s"
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-telemetry-muted uppercase font-label-data">Tagline</span>
              <input
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Built for Odisha roads"
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Base Price (INR)</span>
              <input
                required
                type="number"
                min={1}
                value={form.basePriceInr}
                onChange={(e) => setForm({ ...form, basePriceInr: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-telemetry-muted uppercase font-label-data">Range (km)</span>
                <input
                  required
                  type="number"
                  min={1}
                  value={form.rangeKm}
                  onChange={(e) => setForm({ ...form, rangeKm: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-telemetry-muted uppercase font-label-data">Top km/h</span>
                <input
                  required
                  type="number"
                  min={1}
                  value={form.topSpeedKmh}
                  onChange={(e) => setForm({ ...form, topSpeedKmh: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white"
                />
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-[#16A66A] text-deep-black text-xs font-badge-pill uppercase cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Vehicle'}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-5 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-telemetry-muted hover:text-pure-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {confirmToggle && (
        <div role="alertdialog" aria-label="Confirm vehicle visibility change" className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-red-200">
            {confirmToggle.active ? 'Deactivate' : 'Activate'}{' '}
            <span className="font-mono text-pure-white">{confirmToggle.name}</span>?{' '}
            {confirmToggle.active
              ? 'Inactive vehicles are hidden from public listings and new bookings.'
              : 'Active vehicles appear in public listings and bookings.'}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleConfirmStatus(confirmToggle)}
              className="px-4 py-1.5 rounded-full bg-red-500/25 border border-red-500/60 text-red-100 font-badge-pill text-[10px] uppercase cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmToggle(null)}
              className="px-4 py-1.5 rounded-full border border-surface-border text-telemetry-muted font-badge-pill text-[10px] uppercase hover:text-pure-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading vehicles...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-sm text-telemetry-muted">
            {vehicles.length === 0 ? 'No vehicles found in the database.' : 'No vehicles match your filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3">Specs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3">
                      <span className="block font-medium text-pure-white">{v.name}</span>
                      <span className="block font-mono text-telemetry-muted">{v.slug}</span>
                    </td>
                    <td className="px-4 py-3 text-pure-white">{v.category}</td>
                    <td className="px-4 py-3 font-mono text-pure-white">₹{v.basePriceInr.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">
                      {v.rangeKm} km · {v.topSpeedKmh} km/h · {v.sprint040}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {v.active ? (
                        <span className="text-[#16A66A]">ACTIVE</span>
                      ) : (
                        <span className="text-red-300">INACTIVE</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          className="px-3 py-1 rounded-full border border-surface-border text-pure-white hover:border-primary font-badge-pill text-[10px] uppercase cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmToggle(v)}
                          className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted hover:border-red-400 hover:text-red-300 font-badge-pill text-[10px] uppercase cursor-pointer"
                        >
                          {v.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
