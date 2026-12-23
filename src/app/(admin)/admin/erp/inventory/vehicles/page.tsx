'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  erpApi,
  type SerializedVehicleDetailView,
  type SerializedVehicleReconciliationReport,
  type SerializedVehicleView,
  type SkuView,
  type WarehouseView,
} from '@/lib/api/endpoints/erp';

const INVENTORY_STATUSES = [
  '',
  'RECEIVED',
  'QC_PENDING',
  'QC_HOLD',
  'AVAILABLE',
  'RESERVED',
  'ALLOCATED',
  'DEMO',
  'SOLD',
  'DELIVERED',
  'RETURNED',
  'DAMAGED',
  'SERVICE_HOLD',
  'RETIRED',
];

const QUALITY_STATUSES = ['', 'PENDING', 'PASSED', 'HOLD', 'FAILED'];
const CUSTODIAN_TYPES = ['WAREHOUSE'];
const OWNERSHIP_TYPES = ['COMPANY_OWNED', 'CONSIGNMENT'];

export default function SerializedVehicleRegistryPage() {
  const [vehicles, setVehicles] = useState<SerializedVehicleView[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseView[]>([]);
  const [skus, setSkus] = useState<SkuView[]>([]);
  const [reconcile, setReconcile] = useState<SerializedVehicleReconciliationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Filters
  const [q, setQ] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [modelFilter, setModelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [qualityFilter, setQualityFilter] = useState('');

  // Register form
  const [showRegister, setShowRegister] = useState(false);
  const [vin, setVin] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [skuCode, setSkuCode] = useState('');
  const [vehicleModel, setVehicleModel] = useState('Heroine Prime');
  const [variantName, setVariantName] = useState('Odisha Edition');
  const [colorway, setColorway] = useState('Obsidian Onyx');
  const [motorSerial, setMotorSerial] = useState('');
  const [batterySerial, setBatterySerial] = useState('');
  const [chargerSerial, setChargerSerial] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [custodianType, setCustodianType] = useState('WAREHOUSE');
  const [ownershipType, setOwnershipType] = useState('COMPANY_OWNED');
  const [acquisitionRef, setAcquisitionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Detail & action drawer
  const [detail, setDetail] = useState<SerializedVehicleDetailView | null>(null);
  const [transferWh, setTransferWh] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [qcReason, setQcReason] = useState('');
  const [swapType, setSwapType] = useState('BATTERY');
  const [swapSerial, setSwapSerial] = useState('');
  const [swapReason, setSwapReason] = useState('');

  const refreshData = useCallback(async () => {
    setError('');
    try {
      const [pageData, whList, skuList, rec] = await Promise.all([
        erpApi.listSerializedVehicles({
          q: q.trim() || undefined,
          warehouseCode: warehouseFilter || undefined,
          model: modelFilter.trim() || undefined,
          inventoryStatus: statusFilter || undefined,
          qualityStatus: qualityFilter || undefined,
          page: 0,
          size: 50,
        }),
        erpApi.listWarehouses(),
        erpApi.listSkus(),
        erpApi.reconcileSerializedVehicles(),
      ]);
      setVehicles(pageData.items);
      setWarehouses(whList);
      setSkus(skuList);
      setReconcile(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load serialized vehicle registry');
    } finally {
      setLoading(false);
    }
  }, [q, warehouseFilter, modelFilter, statusFilter, qualityFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      erpApi.listSerializedVehicles({
        q: q.trim() || undefined,
        warehouseCode: warehouseFilter || undefined,
        model: modelFilter.trim() || undefined,
        inventoryStatus: statusFilter || undefined,
        qualityStatus: qualityFilter || undefined,
        page: 0,
        size: 50,
      }),
      erpApi.listWarehouses(),
      erpApi.listSkus(),
      erpApi.reconcileSerializedVehicles(),
    ])
      .then(([pageData, whList, skuList, rec]) => {
        if (!active) return;
        setVehicles(pageData.items);
        setWarehouses(whList);
        setSkus(skuList);
        setReconcile(rec);
        if (!warehouseCode && whList.length > 0) setWarehouseCode(whList[0].code);
        const firstVehSku = skuList.find((s) => s.category === 'VEHICLE');
        if (!skuCode && firstVehSku) setSkuCode(firstVehSku.skuCode);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load serialized vehicle registry');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, warehouseFilter, modelFilter, statusFilter, qualityFilter, warehouseCode, skuCode]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setStatusMsg('');
    if (!vin.trim() || !motorSerial.trim() || !batterySerial.trim() || !warehouseCode.trim() || !skuCode.trim()) {
      setError('VIN, active VEHICLE SKU, motor serial, battery serial, and warehouse are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await erpApi.registerSerializedVehicle({
        assetCode: assetCode.trim() || undefined,
        vin: vin.trim(),
        skuCode: skuCode || undefined,
        vehicleModel: vehicleModel.trim(),
        variantName: variantName.trim(),
        colorway: colorway.trim(),
        motorSerial: motorSerial.trim(),
        batterySerial: batterySerial.trim(),
        chargerSerial: chargerSerial.trim() || undefined,
        warehouseCode: warehouseCode.trim(),
        locationLabel: locationLabel.trim() || undefined,
        custodianType,
        ownershipType,
        acquisitionRef: acquisitionRef.trim() || undefined,
      });
      setStatusMsg(`Registered serialized vehicle ${created.vin} (${created.assetCode}).`);
      setVin('');
      setAssetCode('');
      setMotorSerial('');
      setBatterySerial('');
      setChargerSerial('');
      setLocationLabel('');
      setShowRegister(false);
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register vehicle unit');
    } finally {
      setSubmitting(false);
    }
  }

  async function openDetail(id: string) {
    setError('');
    try {
      const d = await erpApi.getSerializedVehicleDetail(id);
      setDetail(d);
      const altWh = warehouses.find((w) => w.code !== d.unit.warehouseCode);
      setTransferWh(altWh ? altWh.code : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load vehicle detail');
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !transferWh || !transferNotes.trim()) return;
    setError('');
    setStatusMsg('');
    try {
      await erpApi.transferSerializedVehicle(detail.unit.id, {
        targetWarehouseCode: transferWh,
        notes: transferNotes.trim(),
      });
      setStatusMsg(`Transferred ${detail.unit.vin} to ${transferWh}.`);
      setTransferNotes('');
      await Promise.all([refreshData(), openDetail(detail.unit.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to transfer vehicle');
    }
  }

  async function handleQuality(action: 'HOLD' | 'RELEASE' | 'FAIL') {
    if (!detail) return;
    const reason = qcReason.trim() || (action === 'HOLD' ? 'QC inspection hold' : 'QC inspection passed');
    setError('');
    setStatusMsg('');
    try {
      await erpApi.qualityActionSerializedVehicle(detail.unit.id, {
        action,
        reason,
      });
      setStatusMsg(`Quality action ${action} applied to ${detail.unit.vin}.`);
      setQcReason('');
      await Promise.all([refreshData(), openDetail(detail.unit.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply quality action');
    }
  }

  async function handleSwapComponent(e: React.FormEvent) {
    e.preventDefault();
    if (!detail || !swapSerial.trim() || !swapReason.trim()) return;
    setError('');
    setStatusMsg('');
    try {
      await erpApi.swapSerializedVehicleComponent(detail.unit.id, {
        componentType: swapType,
        newSerialNumber: swapSerial.trim(),
        reason: swapReason.trim(),
      });
      setStatusMsg(`${swapType} swapped on ${detail.unit.vin}.`);
      setSwapSerial('');
      setSwapReason('');
      await Promise.all([refreshData(), openDetail(detail.unit.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to swap component');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-[10px] text-primary uppercase tracking-widest">
            Phase 57.1 // Serialized Asset &amp; Component Registry
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">
            Serialized Vehicle Inventory
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/erp/inventory"
            className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-telemetry-muted hover:text-pure-white"
          >
            ← Warehouse Balances
          </Link>
          <button
            type="button"
            onClick={() => setShowRegister((v) => !v)}
            className="px-4 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-[10px] uppercase cursor-pointer"
          >
            {showRegister ? 'Close Registration' : '+ Register Vehicle Unit'}
          </button>
        </div>
      </div>

      {reconcile && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-[#111111] border border-surface-border">
            <span className="text-[10px] font-label-data uppercase text-telemetry-muted">Total Units</span>
            <p className="font-headline-md text-pure-white mt-1">{reconcile.summary.totalUnits}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#111111] border border-surface-border">
            <span className="text-[10px] font-label-data uppercase text-[#16A66A]">Available</span>
            <p className="font-headline-md text-[#16A66A] mt-1">{reconcile.summary.availableUnits}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#111111] border border-surface-border">
            <span className="text-[10px] font-label-data uppercase text-amber-300">QC Hold</span>
            <p className="font-headline-md text-amber-300 mt-1">{reconcile.summary.qcHoldUnits}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#111111] border border-surface-border">
            <span className="text-[10px] font-label-data uppercase text-telemetry-muted">In Transit</span>
            <p className="font-headline-md text-pure-white mt-1">{reconcile.summary.inTransitUnits}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#111111] border border-surface-border col-span-2 sm:col-span-1">
            <span className="text-[10px] font-label-data uppercase text-telemetry-muted">Reconciliation</span>
            <p className={`text-sm font-mono mt-2 ${reconcile.balanced ? 'text-[#16A66A]' : 'text-red-400'}`}>
              {reconcile.balanced ? 'BALANCED' : 'DISCREPANCY'}
            </p>
          </div>
        </section>
      )}

      {showRegister && (
        <form
          onSubmit={handleRegister}
          className="p-6 rounded-2xl bg-[#111111] border border-primary/40 space-y-4"
        >
          <h2 className="font-headline-sm text-pure-white uppercase">Register Physical Vehicle Unit</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="VIN / Chassis Number *"
              value={vin}
              onChange={(e) => setVin(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Asset Code (auto if blank)"
              value={assetCode}
              onChange={(e) => setAssetCode(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Vehicle Model *"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Variant *"
              value={variantName}
              onChange={(e) => setVariantName(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Colorway *"
              value={colorway}
              onChange={(e) => setColorway(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Motor Serial *"
              value={motorSerial}
              onChange={(e) => setMotorSerial(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Battery Serial *"
              value={batterySerial}
              onChange={(e) => setBatterySerial(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Charger Serial (optional)"
              value={chargerSerial}
              onChange={(e) => setChargerSerial(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
            <select
              aria-label="Warehouse"
              value={warehouseCode}
              onChange={(e) => setWarehouseCode(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.code}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Linked SKU"
              value={skuCode}
              onChange={(e) => setSkuCode(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            >
              <option value="">Select VEHICLE SKU *</option>
              {skus
                .filter((s) => s.category === 'VEHICLE')
                .map((s) => (
                  <option key={s.id} value={s.skuCode}>
                    {s.skuCode} — {s.name}
                  </option>
                ))}
            </select>
            <select
              aria-label="Custodian Type"
              value={custodianType}
              onChange={(e) => setCustodianType(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            >
              {CUSTODIAN_TYPES.map((c) => (
                <option key={c} value={c}>
                  Custody: {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Ownership Type"
              value={ownershipType}
              onChange={(e) => setOwnershipType(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            >
              {OWNERSHIP_TYPES.map((o) => (
                <option key={o} value={o}>
                  Ownership: {o}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Location Bay / Zone"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
            />
            <input
              type="text"
              placeholder="Acquisition / PO Ref"
              value={acquisitionRef}
              onChange={(e) => setAcquisitionRef(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#0E0E0E] border border-surface-border text-xs text-pure-white font-mono outline-none focus:border-primary"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRegister(false)}
              className="px-4 py-2 rounded-full border border-surface-border text-xs text-telemetry-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-primary text-deep-black text-xs font-badge-pill uppercase cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register Scooter Unit'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="search"
          aria-label="Search VIN, asset code, motor, battery, or charger serial"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search VIN, asset, motor, battery..."
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        />
        <select
          aria-label="Filter by warehouse"
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        >
          <option value="">All Warehouses</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.code}>
              {w.code}
            </option>
          ))}
        </select>
        <input
          type="text"
          aria-label="Filter by model"
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          placeholder="Filter by model..."
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        />
        <select
          aria-label="Filter by inventory status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        >
          {INVENTORY_STATUSES.map((st) => (
            <option key={st || 'ALL'} value={st}>
              {st ? `Status: ${st}` : 'All Lifecycle Statuses'}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by quality status"
          value={qualityFilter}
          onChange={(e) => setQualityFilter(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white outline-none focus:border-primary"
        >
          {QUALITY_STATUSES.map((qs) => (
            <option key={qs || 'ALL'} value={qs}>
              {qs ? `QC: ${qs}` : 'All Quality States'}
            </option>
          ))}
        </select>
      </div>

      {statusMsg && (
        <div role="status" className="p-4 rounded-xl bg-primary/10 border border-primary/30 text-sm text-primary">
          {statusMsg}
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-sm text-red-300">
          {error}
        </div>
      )}

      {detail && (
        <section className="p-6 rounded-2xl bg-[#111111] border border-primary/50 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-xs text-primary">{detail.unit.assetCode}</span>
              <h2 className="font-headline-md text-pure-white uppercase">
                {detail.unit.vin} — {detail.unit.vehicleModel} ({detail.unit.colorway})
              </h2>
              <p className="text-xs text-telemetry-muted mt-1">
                Custody: <span className="text-pure-white">{detail.unit.custodianType}</span> ({detail.unit.custodianName}) ·
                Ownership: <span className="text-pure-white">{detail.unit.ownershipType}</span> ({detail.unit.ownerPartyName})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetail(null)}
              className="px-3 py-1 rounded-full border border-surface-border text-xs text-telemetry-muted cursor-pointer"
            >
              Close Detail
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form onSubmit={handleTransfer} className="p-4 rounded-xl bg-[#0E0E0E] border border-surface-border space-y-3">
              <h3 className="text-xs font-badge-pill uppercase text-pure-white">Warehouse Transfer</h3>
              {['SOLD', 'DELIVERED', 'RETIRED'].includes(detail.unit.inventoryStatus) ? (
                <p className="text-xs text-telemetry-muted">
                  Warehouse transfer is disabled for {detail.unit.inventoryStatus} units.
                </p>
              ) : (
                <>
                  <select
                    value={transferWh}
                    onChange={(e) => setTransferWh(e.target.value)}
                    className="w-full px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white"
                  >
                    <option value="">Select target warehouse</option>
                    {warehouses
                      .filter((w) => w.code !== detail.unit.warehouseCode)
                      .map((w) => (
                        <option key={w.id} value={w.code}>
                          {w.code} — {w.name}
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Transfer notes *"
                    value={transferNotes}
                    onChange={(e) => setTransferNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white"
                  />
                  <button
                    type="submit"
                    disabled={!transferWh || !transferNotes.trim()}
                    className="w-full py-2 rounded-full bg-primary text-deep-black text-[10px] font-badge-pill uppercase cursor-pointer disabled:opacity-40"
                  >
                    Transfer Unit
                  </button>
                </>
              )}
            </form>

            <div className="p-4 rounded-xl bg-[#0E0E0E] border border-surface-border space-y-3">
              <h3 className="text-xs font-badge-pill uppercase text-pure-white">
                Quality Hold &amp; Release ({detail.unit.qualityStatus})
              </h3>
              <input
                type="text"
                placeholder="Inspection reason / notes"
                value={qcReason}
                onChange={(e) => setQcReason(e.target.value)}
                className="w-full px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleQuality('HOLD')}
                  className="flex-1 py-2 rounded-full border border-amber-400/60 text-amber-300 text-[10px] font-badge-pill uppercase cursor-pointer"
                >
                  Place QC Hold
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuality('RELEASE')}
                  className="flex-1 py-2 rounded-full border border-[#16A66A]/60 text-[#16A66A] text-[10px] font-badge-pill uppercase cursor-pointer"
                >
                  Release QC
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuality('FAIL')}
                  className="flex-1 py-2 rounded-full border border-red-400/60 text-red-300 text-[10px] font-badge-pill uppercase cursor-pointer"
                >
                  Fail QC
                </button>
              </div>
            </div>

            <form onSubmit={handleSwapComponent} className="p-4 rounded-xl bg-[#0E0E0E] border border-surface-border space-y-2">
              <h3 className="text-xs font-badge-pill uppercase text-pure-white">Swap Fitted Component</h3>
              <div className="flex gap-2">
                <select
                  value={swapType}
                  onChange={(e) => setSwapType(e.target.value)}
                  className="px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white"
                >
                  <option value="MOTOR">MOTOR</option>
                  <option value="BATTERY">BATTERY</option>
                  <option value="CHARGER">CHARGER</option>
                </select>
                <input
                  type="text"
                  placeholder="New Serial *"
                  value={swapSerial}
                  onChange={(e) => setSwapSerial(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white font-mono"
                />
              </div>
              <input
                type="text"
                placeholder="Replacement reason *"
                value={swapReason}
                onChange={(e) => setSwapReason(e.target.value)}
                className="w-full px-3 py-2 rounded-full bg-[#111111] border border-surface-border text-xs text-pure-white"
              />
              <button
                type="submit"
                disabled={!swapSerial.trim() || !swapReason.trim()}
                className="w-full py-2 rounded-full border border-surface-border text-pure-white hover:border-primary text-[10px] font-badge-pill uppercase cursor-pointer disabled:opacity-40"
              >
                Record Component Swap
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#0E0E0E] border border-surface-border space-y-2">
              <h3 className="text-xs font-badge-pill uppercase text-telemetry-muted">Component Assignment History</h3>
              <ul className="space-y-1.5 text-xs">
                {detail.components.map((c) => (
                  <li key={c.id} className="flex flex-wrap justify-between gap-2 border-b border-surface-border/40 pb-1">
                    <span className="font-mono text-pure-white">
                      {c.componentType}: {c.serialNumber}
                    </span>
                    <span className={c.active ? 'text-[#16A66A] font-mono' : 'text-telemetry-muted font-mono'}>
                      {c.active ? 'ACTIVE' : 'REPLACED'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-[#0E0E0E] border border-surface-border space-y-2">
              <h3 className="text-xs font-badge-pill uppercase text-telemetry-muted">Movement &amp; Lifecycle Timeline</h3>
              <ul className="space-y-1.5 text-xs">
                {detail.history.map((h) => (
                  <li key={h.id} className="border-b border-surface-border/40 pb-1">
                    <div className="flex justify-between gap-2">
                      <span className="font-mono text-primary">{h.eventType}</span>
                      <span className="font-mono text-telemetry-muted">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-telemetry-muted">{h.notes}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="rounded-2xl bg-[#111111] border border-surface-border overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-telemetry-muted">Loading serialized vehicle units...</div>
        ) : vehicles.length === 0 ? (
          <div className="p-6 text-sm text-telemetry-muted">
            No serialized vehicle units match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0E0E0E] text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-4 py-3">VIN / Asset</th>
                  <th className="px-4 py-3">Model &amp; Color</th>
                  <th className="px-4 py-3">Component Serials</th>
                  <th className="px-4 py-3">Location &amp; Custody</th>
                  <th className="px-4 py-3">Status / QC</th>
                  <th className="px-4 py-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 font-mono">
                      <span className="block text-pure-white">{v.vin}</span>
                      <span className="block text-[10px] text-telemetry-muted">{v.assetCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block text-pure-white">{v.vehicleModel}</span>
                      <span className="block text-[11px] text-telemetry-muted">
                        {v.variantName} · {v.colorway}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-telemetry-muted">
                      <div>M: {v.motorSerial}</div>
                      <div>B: {v.batterySerial}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block text-pure-white">{v.warehouseCode || v.custodianName}</span>
                      <span className="block text-[10px] text-telemetry-muted">
                        {v.ownershipType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">
                      <span className="block text-pure-white">{v.inventoryStatus}</span>
                      <span
                        className={`block text-[10px] ${
                          v.qualityStatus === 'PASSED'
                            ? 'text-[#16A66A]'
                            : v.qualityStatus === 'HOLD'
                              ? 'text-amber-300'
                              : 'text-telemetry-muted'
                        }`}
                      >
                        QC: {v.qualityStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openDetail(v.id)}
                        className="px-3 py-1 rounded-full border border-primary/50 text-primary font-badge-pill text-[10px] uppercase cursor-pointer"
                      >
                        Inspect / Move
                      </button>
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
