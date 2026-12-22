'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  adjustAdminInventory,
  createAdminInventory,
  fetchAdminDealers,
  fetchAdminInventory,
  fetchAdminVehicles,
  fetchInventoryMovements,
  updateAdminInventoryStatus,
  type AdminInventoryView,
  type AdminVehicleView,
  type DealerAdminView,
  type InventoryMovementView,
} from '@/lib/api/endpoints/admin';

const INV_STATUSES = ['UNVERIFIED', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'];

export default function AdminInventoryPage() {
  const [items, setItems] = useState<AdminInventoryView[]>([]);
  const [dealers, setDealers] = useState<DealerAdminView[]>([]);
  const [vehicles, setVehicles] = useState<AdminVehicleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    dealerId: '',
    vehicleId: '',
    colorwaySlug: '',
    availableQty: '0',
    reason: 'Initial inventory record',
  });
  const [adjustTarget, setAdjustTarget] = useState<AdminInventoryView | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [historyTarget, setHistoryTarget] = useState<AdminInventoryView | null>(null);
  const [movements, setMovements] = useState<InventoryMovementView[]>([]);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invList, dList, vList] = await Promise.all([
        fetchAdminInventory(),
        fetchAdminDealers(),
        fetchAdminVehicles(),
      ]);
      setItems(invList);
      setDealers(dList);
      setVehicles(vList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminInventory(), fetchAdminDealers(), fetchAdminVehicles()])
      .then(([invList, dList, vList]) => {
        if (!active) return;
        setItems(invList);
        setDealers(dList);
        setVehicles(vList);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load inventory.');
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
    if (!q) return items;
    return items.filter(
      (i) =>
        i.dealerName.toLowerCase().includes(q) ||
        i.dealerCity.toLowerCase().includes(q) ||
        i.vehicleName.toLowerCase().includes(q) ||
        i.colorwaySlug.toLowerCase().includes(q)
    );
  }, [items, query]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setStatusMessage('');
    const qty = Number(createForm.availableQty);
    if (!Number.isInteger(qty) || qty < 0) {
      setError('Initial quantity must be a non-negative whole number.');
      return;
    }
    setBusy(true);
    try {
      const created = await createAdminInventory({
        dealerId: createForm.dealerId,
        vehicleId: createForm.vehicleId,
        colorwaySlug: createForm.colorwaySlug.trim().toLowerCase(),
        availableQty: qty,
        reason: createForm.reason.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setShowCreate(false);
      setCreateForm({ dealerId: '', vehicleId: '', colorwaySlug: '', availableQty: '0', reason: 'Initial inventory record' });
      setStatusMessage(`Created inventory slot ${created.vehicleName} (${created.colorwaySlug}) at ${created.dealerName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create inventory slot.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !adjustTarget) return;
    setError('');
    setStatusMessage('');
    const delta = Number(adjustDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      setError('Adjustment delta must be a non-zero whole number.');
      return;
    }
    if (adjustTarget.availableQty + delta < 0) {
      setError(`Adjustment would result in negative stock (${adjustTarget.availableQty + delta}).`);
      return;
    }
    setBusy(true);
    try {
      const updated = await adjustAdminInventory(adjustTarget.id, {
        deltaAvailable: delta,
        reason: adjustReason.trim(),
      });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setAdjustTarget(null);
      setAdjustDelta('');
      setAdjustReason('');
      setStatusMessage(`Adjusted ${updated.vehicleName} (${updated.colorwaySlug}) to ${updated.availableQty}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to adjust inventory.');
    } finally {
      setBusy(false);
    }
  }

  async function openHistory(inv: AdminInventoryView) {
    setHistoryTarget(inv);
    setMovements([]);
    setError('');
    try {
      const list = await fetchInventoryMovements(inv.id);
      setMovements(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory history.');
    }
  }

  async function handleStatusChange(id: string, nextStatus: string) {
    setError('');
    setStatusMessage('');
    try {
      const updated = await updateAdminInventoryStatus(id, nextStatus);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setStatusMessage(`Inventory status updated to ${updated.status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[11px] text-[#16A66A] uppercase tracking-widest">
            Stock &amp; Movements // PostgreSQL (V12)
          </span>
          <h1 className="font-headline-lg text-2xl sm:text-3xl text-pure-white uppercase mt-0.5">
            Dealer Inventory
          </h1>
          <p className="text-xs text-telemetry-muted mt-1">
            Row-locked, non-negative stock management backed by `vehicle_inventory` and immutable `inventory_movements`.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary disabled:opacity-50 cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="px-4 py-2 rounded-full bg-[#16A66A] text-deep-black text-xs font-badge-pill uppercase cursor-pointer"
          >
            + Add Slot
          </button>
        </div>
      </div>

      <input
        type="search"
        aria-label="Search inventory"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search dealer, city, vehicle, or colorway..."
        className="w-full px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-sm text-pure-white placeholder-telemetry-muted outline-none focus:border-primary"
      />

      {statusMessage && <div role="status" className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-sm text-primary">{statusMessage}</div>}
      {error && <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-sm text-red-300">{error}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-4 text-xs">
          <h2 className="font-headline-sm text-pure-white uppercase">Create Inventory Slot</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Dealer</span>
              <select required value={createForm.dealerId} onChange={(e) => setCreateForm({ ...createForm, dealerId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white">
                <option value="">Select dealer...</option>
                {dealers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.city})</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Vehicle</span>
              <select required value={createForm.vehicleId} onChange={(e) => setCreateForm({ ...createForm, vehicleId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white">
                <option value="">Select vehicle...</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name} {v.active ? '' : '(INACTIVE)'}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Colorway Slug</span>
              <input required value={createForm.colorwaySlug} onChange={(e) => setCreateForm({ ...createForm, colorwaySlug: e.target.value })} placeholder="pearl-white" className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            </label>
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Initial Qty</span>
              <input required type="number" min={0} value={createForm.availableQty} onChange={(e) => setCreateForm({ ...createForm, availableQty: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            </label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-full bg-[#16A66A] text-deep-black font-badge-pill uppercase cursor-pointer disabled:opacity-50">Save Slot</button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2 rounded-full border border-surface-border text-telemetry-muted font-badge-pill uppercase cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      {adjustTarget && (
        <form onSubmit={handleAdjust} className="p-5 rounded-2xl bg-[#111111] border border-primary/40 space-y-3 text-xs">
          <h2 className="font-headline-sm text-pure-white uppercase">
            Adjust Stock — {adjustTarget.vehicleName} ({adjustTarget.colorwaySlug}) · Current: {adjustTarget.availableQty}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-telemetry-muted uppercase font-label-data">Delta (+/-)</span>
              <input required type="number" value={adjustDelta} onChange={(e) => setAdjustDelta(e.target.value)} placeholder="e.g. 5 or -2" className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-telemetry-muted uppercase font-label-data">Reason (min 3 chars)</span>
              <input required minLength={3} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Received shipment / cycle count adjustment" className="w-full px-3 py-2 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white" />
            </label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-full bg-[#16A66A] text-deep-black font-badge-pill uppercase cursor-pointer disabled:opacity-50">Confirm Adjustment</button>
            <button type="button" onClick={() => setAdjustTarget(null)} className="px-5 py-2 rounded-full border border-surface-border text-telemetry-muted font-badge-pill uppercase cursor-pointer">Cancel</button>
          </div>
        </form>
      )}

      <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading inventory...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-sm text-telemetry-muted">No inventory slots recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">Dealer</th>
                  <th className="px-4 py-3">Vehicle / Color</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Reserved</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3">
                      <span className="block text-pure-white">{inv.dealerName}</span>
                      <span className="block text-telemetry-muted">{inv.dealerCity}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block text-pure-white">{inv.vehicleName}</span>
                      <span className="block font-mono text-telemetry-muted">{inv.colorwaySlug}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#16A66A] font-semibold">{inv.availableQty}</td>
                    <td className="px-4 py-3 font-mono text-telemetry-muted">{inv.reservedQty}</td>
                    <td className="px-4 py-3">
                      <select aria-label={`Status for ${inv.vehicleSlug}`} value={inv.status} onChange={(e) => handleStatusChange(inv.id, e.target.value)} className="px-2 py-1 rounded-lg bg-[#0E0E0E] border border-surface-border text-pure-white text-xs">
                        {INV_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button type="button" onClick={() => setAdjustTarget(inv)} className="px-3 py-1 rounded-full border border-surface-border text-pure-white hover:border-primary font-badge-pill text-[10px] uppercase cursor-pointer">Adjust</button>
                      <button type="button" onClick={() => openHistory(inv)} className="px-3 py-1 rounded-full border border-surface-border text-telemetry-muted hover:text-pure-white font-badge-pill text-[10px] uppercase cursor-pointer">History</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {historyTarget && (
        <section className="p-5 rounded-2xl bg-[#111111] border border-surface-border space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-pure-white uppercase">
              Movement History — {historyTarget.vehicleName} ({historyTarget.colorwaySlug})
            </h2>
            <button type="button" onClick={() => setHistoryTarget(null)} className="text-telemetry-muted hover:text-pure-white cursor-pointer">Close</button>
          </div>
          {movements.length === 0 ? (
            <p className="text-telemetry-muted">No stock movements recorded yet.</p>
          ) : (
            <div className="divide-y divide-surface-border">
              {movements.map((m) => (
                <div key={m.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className={`font-mono font-semibold ${m.deltaAvailable >= 0 ? 'text-[#16A66A]' : 'text-red-300'}`}>
                      {m.deltaAvailable >= 0 ? `+${m.deltaAvailable}` : m.deltaAvailable}
                    </span>
                    <span className="ml-2 text-pure-white">{m.reason}</span>
                  </div>
                  <span className="font-mono text-telemetry-muted">{new Date(m.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
