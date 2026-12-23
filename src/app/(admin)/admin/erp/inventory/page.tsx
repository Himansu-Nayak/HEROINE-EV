'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  erpApi,
  formatPaiseToInr,
  type ReconciliationReport,
  type SkuView,
  type StockBalanceView,
  type WarehouseView,
} from '@/lib/api/endpoints/erp';

export default function ErpWarehouseInventoryPage() {
  const [warehouses, setWarehouses] = useState<WarehouseView[]>([]);
  const [skus, setSkus] = useState<SkuView[]>([]);
  const [balances, setBalances] = useState<StockBalanceView[]>([]);
  const [reconcile, setReconcile] = useState<ReconciliationReport | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuCategory, setSkuCategory] = useState('VEHICLE');
  const [unitCostRupees, setUnitCostRupees] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [w, s, b, r] = await Promise.all([
        erpApi.listWarehouses(),
        erpApi.listSkus(),
        erpApi.listStockBalances(),
        erpApi.reconcileInventory(),
      ]);
      setWarehouses(w);
      setSkus(s);
      setBalances(b);
      setReconcile(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load warehouse inventory');
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void load();
    });
    return () => cancelAnimationFrame(id);
  }, [load]);

  async function handleCreateSku(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    const paise = Math.round(Number(unitCostRupees) * 100);
    if (!skuCode.trim() || !skuName.trim() || !Number.isFinite(paise) || paise < 0) {
      setError('SKU code, name, and valid unit cost are required.');
      return;
    }
    try {
      const created = await erpApi.createSku({
        skuCode: skuCode.trim(),
        name: skuName.trim(),
        category: skuCategory,
        unitCostPaise: paise,
        sellingPricePaise: Math.round(paise * 1.15),
        taxRateBps: 500,
        reorderThreshold: 5,
        serialTracked: skuCategory === 'VEHICLE',
      });
      setStatus(`Created SKU ${created.skuCode}`);
      setSkuCode('');
      setSkuName('');
      setUnitCostRupees('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create SKU');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
            Inventory / Warehouse Portal // Immutable Stock Ledger
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">
            Multi-Warehouse Stock &amp; Valuation
          </h1>
        </div>
        <a
          href="/admin/erp/inventory/vehicles"
          className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase"
        >
          Serialized Vehicle Registry (VIN) →
        </a>
      </div>

      {error && <div role="alert" className="p-3 rounded-xl bg-error/10 border border-error/40 text-xs text-error">{error}</div>}
      {status && <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/40 text-xs text-primary">{status}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
          <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Active Warehouses</span>
          <div className="font-headline-sm text-lg text-pure-white mt-1">{warehouses.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
          <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Catalog SKUs</span>
          <div className="font-headline-sm text-lg text-pure-white mt-1">{skus.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
          <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Movement Reconciliation</span>
          <div className="font-headline-sm text-lg text-primary mt-1">{reconcile?.balanced ? 'BALANCED' : 'CHECK'}</div>
        </div>
      </div>

      <form onSubmit={handleCreateSku} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Register Product / Component SKU</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input type="text" placeholder="SKU Code (e.g. BAT-HD-3KWH)" value={skuCode} onChange={(e) => setSkuCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="SKU Name" value={skuName} onChange={(e) => setSkuName(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <select value={skuCategory} onChange={(e) => setSkuCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
            <option value="VEHICLE">VEHICLE</option>
            <option value="BATTERY">BATTERY</option>
            <option value="CHARGER">CHARGER</option>
            <option value="MOTOR">MOTOR</option>
            <option value="CONTROLLER">CONTROLLER</option>
            <option value="SPARE_PART">SPARE_PART</option>
            <option value="ACCESSORY">ACCESSORY</option>
          </select>
          <input type="number" step="0.01" placeholder="Unit Cost (INR)" value={unitCostRupees} onChange={(e) => setUnitCostRupees(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
        </div>
        <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
          Add SKU
        </button>
      </form>

      <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border overflow-x-auto">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm mb-3">Stock Balances by Warehouse ({balances.length})</h2>
        {balances.length === 0 ? (
          <p className="text-xs text-telemetry-muted">No warehouse stock movements recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="text-telemetry-muted border-b border-surface-border uppercase">
              <tr>
                <th className="py-2 pr-3">Warehouse</th>
                <th className="py-2 pr-3">SKU</th>
                <th className="py-2 pr-3 text-right">On Hand</th>
                <th className="py-2 pr-3 text-right">Reserved</th>
                <th className="py-2 pr-3 text-right">Available</th>
                <th className="py-2 text-right">Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/50 text-pure-white">
              {balances.map((b) => (
                <tr key={`${b.warehouseId}-${b.skuId}`}>
                  <td className="py-2 pr-3 font-mono text-primary">{b.warehouseCode}</td>
                  <td className="py-2 pr-3">{b.skuCode} · {b.skuName}</td>
                  <td className="py-2 pr-3 text-right font-mono">{b.onHandQty}</td>
                  <td className="py-2 pr-3 text-right font-mono">{b.reservedQty}</td>
                  <td className="py-2 pr-3 text-right font-mono">{b.availableQty}</td>
                  <td className="py-2 text-right font-mono">{formatPaiseToInr(b.valuationPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
