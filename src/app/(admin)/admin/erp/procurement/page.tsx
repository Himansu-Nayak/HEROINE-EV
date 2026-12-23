'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  erpApi,
  formatPaiseToInr,
  type GrnView,
  type ProcurementReconciliationView,
  type PurchaseOrderDetailView,
  type PurchaseOrderView,
  type SkuView,
  type SupplierInvoiceView,
  type SupplierView,
  type WarehouseView,
} from '@/lib/api/endpoints/erp';

interface SerialDraft {
  vin: string;
  motorSerial: string;
  batterySerial: string;
}

export default function ErpProcurementPage() {
  const [suppliers, setSuppliers] = useState<SupplierView[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseView[]>([]);
  const [skus, setSkus] = useState<SkuView[]>([]);
  const [pos, setPos] = useState<PurchaseOrderView[]>([]);
  const [grns, setGrns] = useState<GrnView[]>([]);
  const [supplierInvoices, setSupplierInvoices] = useState<SupplierInvoiceView[]>([]);
  const [reconcile, setReconcile] = useState<ProcurementReconciliationView | null>(null);
  const [selectedPo, setSelectedPo] = useState<PurchaseOrderDetailView | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  // Supplier form
  const [supCode, setSupCode] = useState('');
  const [supName, setSupName] = useState('');
  const [supGstin, setSupGstin] = useState('');

  // PO form
  const [poSupCode, setPoSupCode] = useState('');
  const [poWhCode, setPoWhCode] = useState('');
  const [poSkuCode, setPoSkuCode] = useState('');
  const [poQty, setPoQty] = useState('5');
  const [poUnitCost, setPoUnitCost] = useState('10500000');

  // Partial GRN form
  const [grnChallan, setGrnChallan] = useState('');
  const [grnLineId, setGrnLineId] = useState('');
  const [grnQty, setGrnQty] = useState('1');
  const [serialDrafts, setSerialDrafts] = useState<SerialDraft[]>([
    { vin: '', motorSerial: '', batterySerial: '' },
  ]);

  // QC & Supplier Invoice forms
  const [qcRemarks, setQcRemarks] = useState('Incoming inspection');
  const [invPoLineId, setInvPoLineId] = useState('');
  const [invGrnLineId, setInvGrnLineId] = useState('');
  const [invNumber, setInvNumber] = useState('');
  const [invQty, setInvQty] = useState('1');
  const [invUnitCost, setInvUnitCost] = useState('10500000');
  const [invTaxBps, setInvTaxBps] = useState('500');

  const [grnLoadError, setGrnLoadError] = useState('');
  const [invoiceLoadError, setInvoiceLoadError] = useState('');
  const [reconcileLoadError, setReconcileLoadError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setGrnLoadError('');
    setInvoiceLoadError('');
    setReconcileLoadError('');
    try {
      const [s, w, k, p] = await Promise.all([
        erpApi.listSuppliers(),
        erpApi.listWarehouses(),
        erpApi.listSkus(),
        erpApi.listPurchaseOrders(),
      ]);
      const [grnRes, invRes, recRes] = await Promise.allSettled([
        erpApi.listGrns(),
        erpApi.listSupplierInvoices(),
        erpApi.getProcurementReconciliation(),
      ]);
      setSuppliers(s);
      setWarehouses(w);
      setSkus(k);
      setPos(p);
      if (grnRes.status === 'fulfilled') {
        setGrns(grnRes.value);
      } else {
        setGrns([]);
        setGrnLoadError(grnRes.reason instanceof Error ? grnRes.reason.message : 'Unable to load GRNs');
      }
      if (invRes.status === 'fulfilled') {
        setSupplierInvoices(invRes.value);
      } else {
        setSupplierInvoices([]);
        setInvoiceLoadError(invRes.reason instanceof Error ? invRes.reason.message : 'Unable to load supplier invoices');
      }
      if (recRes.status === 'fulfilled') {
        setReconcile(recRes.value);
      } else {
        setReconcile(null);
        setReconcileLoadError(recRes.reason instanceof Error ? recRes.reason.message : 'Unable to load reconciliation');
      }
      if (s.length > 0 && !poSupCode) setPoSupCode(s[0].code);
      if (w.length > 0 && !poWhCode) setPoWhCode(w[0].code);
      if (k.length > 0 && !poSkuCode) setPoSkuCode(k[0].skuCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load procurement & invoices');
    }
  }, [poSkuCode, poSupCode, poWhCode]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void load();
    });
    return () => cancelAnimationFrame(id);
  }, [load]);

  async function openPo(poId: string) {
    setError('');
    try {
      const detail = await erpApi.getPurchaseOrderDetail(poId);
      setSelectedPo(detail);
      if (detail.lines.length > 0) {
        const first = detail.lines[0];
        setGrnLineId(first.id);
        setInvPoLineId(first.id);
        setInvUnitCost(String(first.unitCostPaise));
        setInvTaxBps(String(first.taxRateBps));
      }
      const eligibleLine = detail.grns.flatMap((g) => g.lines).find((gl) => gl.eligibleToInvoiceQty > 0);
      if (eligibleLine) {
        setInvGrnLineId(eligibleLine.id);
      } else if (detail.grns.length > 0 && detail.grns[0].lines.length > 0) {
        setInvGrnLineId(detail.grns[0].lines[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PO detail');
    }
  }

  function handleGrnQtyChange(val: string) {
    setGrnQty(val);
    const n = Math.max(1, Math.min(25, Number.parseInt(val || '1', 10) || 1));
    setSerialDrafts((prev) => {
      const next = [...prev];
      while (next.length < n) next.push({ vin: '', motorSerial: '', batterySerial: '' });
      return next.slice(0, n);
    });
  }

  async function handleCreateSupplier(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!supCode.trim() || !supName.trim()) {
      setError('Supplier code and name are required.');
      return;
    }
    try {
      const created = await erpApi.createSupplier({
        code: supCode.trim(),
        name: supName.trim(),
        gstin: supGstin.trim() || null,
        paymentTermsDays: 30,
      });
      setStatus(`Added supplier ${created.code}`);
      setSupCode('');
      setSupName('');
      setSupGstin('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create supplier');
    }
  }

  async function handleCreatePo(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    try {
      const sku = skus.find((s) => s.skuCode === poSkuCode);
      const created = await erpApi.createPurchaseOrder({
        supplierCode: poSupCode,
        warehouseCode: poWhCode,
        items: [
          {
            skuCode: poSkuCode,
            quantity: Number.parseInt(poQty, 10),
            unitCostPaise: Number.parseInt(poUnitCost, 10),
            taxRateBps: sku?.taxRateBps ?? 500,
          },
        ],
      });
      setStatus(`Created Purchase Order ${created.poNumber}`);
      await load();
      await openPo(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create PO');
    }
  }

  async function handleCreateGrn(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPo) return;
    setError('');
    setStatus('');
    const line = selectedPo.lines.find((l) => l.id === grnLineId);
    if (!line) {
      setError('Select a PO line to receive.');
      return;
    }
    const qty = Number.parseInt(grnQty, 10);
    try {
      const grn = await erpApi.createGrn(selectedPo.order.id, {
        challanNumber: grnChallan.trim(),
        idempotencyKey: `ui-grn-${selectedPo.order.id}-${grnChallan.trim()}`,
        lines: [
          {
            poLineId: line.id,
            receivedQty: qty,
            serializedUnits: line.serialTracked ? serialDrafts.slice(0, qty) : [],
          },
        ],
      });
      setStatus(`Created GRN ${grn.grnNumber} (${grn.status})`);
      setGrnChallan('');
      await Promise.all([load(), openPo(selectedPo.order.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create GRN');
    }
  }

  async function handleQc(grnId: string, inspectionId: string, decision: 'PASS' | 'HOLD' | 'FAIL') {
    setError('');
    setStatus('');
    try {
      const updated = await erpApi.inspectGrnItem(grnId, {
        inspectionId,
        decision,
        remarks: qcRemarks.trim() || `QC ${decision}`,
      });
      setStatus(`QC ${decision} recorded on ${updated.grnNumber}`);
      await Promise.all([load(), selectedPo ? openPo(selectedPo.order.id) : Promise.resolve()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record QC decision');
    }
  }

  async function handleRegisterInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPo) return;
    setError('');
    setStatus('');
    try {
      const qty = Number.parseInt(invQty, 10);
      if (!invGrnLineId) {
        setError('Select an accepted GRN receipt line to allocate this invoice against.');
        return;
      }
      const created = await erpApi.registerSupplierInvoice({
        poId: selectedPo.order.id,
        invoiceNumber: invNumber.trim(),
        invoiceDate: new Date().toISOString().slice(0, 10),
        freightPaise: 0,
        discountPaise: 0,
        idempotencyKey: `ui-sinv-${selectedPo.order.id}-${invNumber.trim()}`,
        lines: [
          {
            poLineId: invPoLineId,
            invoicedQty: qty,
            unitCostPaise: Number.parseInt(invUnitCost, 10),
            taxRateBps: Number.parseInt(invTaxBps, 10),
            grnAllocations: [{ grnLineId: invGrnLineId, allocatedQty: qty }],
          },
        ],
      });
      setStatus(`Registered invoice ${created.invoiceNumber} (${created.matchStatus})`);
      setInvNumber('');
      await Promise.all([load(), openPo(selectedPo.order.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register supplier invoice');
    }
  }

  const activeGrnLine = selectedPo?.lines.find((l) => l.id === grnLineId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
            Phase 57.2 // Procurement, Partial GRN, QC &amp; 3-Way Match
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">
            Procurement, GRN &amp; GRNI Control
          </h1>
        </div>
        {reconcile ? (
          <div className="px-4 py-2 rounded-full border border-surface-border bg-surface-dark text-xs font-mono">
            GRNI Net: <span className="text-primary">{formatPaiseToInr(reconcile.grniNetBalancePaise)}</span> ·{' '}
            AP: <span className="text-pure-white">{formatPaiseToInr(reconcile.apPostedCreditPaise)}</span> ·{' '}
            <span className={reconcile.balanced ? 'text-[#16A66A]' : 'text-error'}>
              {reconcile.balanced ? 'BALANCED' : 'DISCREPANCY'}
            </span>
          </div>
        ) : reconcileLoadError ? (
          <div role="alert" className="px-4 py-2 rounded-full border border-error/40 bg-error/10 text-xs text-error">
            Reconciliation unavailable: {reconcileLoadError}
          </div>
        ) : null}
      </div>

      {reconcile && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ['Ordered', reconcile.totalOrderedQty],
            ['GRN Received', reconcile.totalReceivedQty],
            ['Legacy Received', reconcile.totalLegacyReceivedQty],
            ['Accepted', reconcile.totalAcceptedQty],
            ['QC Hold', reconcile.totalQcHoldQty],
            ['Rejected', reconcile.totalRejectedQty],
            ['Invoiced (Posted)', reconcile.totalInvoicedQty],
          ].map(([label, val]) => (
            <div key={String(label)} className="p-3 rounded-xl bg-surface-dark border border-surface-border">
              <div className="text-[10px] font-label-data uppercase text-telemetry-muted">{label}</div>
              <div className="font-headline-md text-pure-white mt-0.5">{val}</div>
            </div>
          ))}
        </div>
      )}

      {error && <div role="alert" className="p-3 rounded-xl bg-error/10 border border-error/40 text-xs text-error">{error}</div>}
      {status && <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/40 text-xs text-primary">{status}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleCreateSupplier} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <h2 className="font-headline-sm text-pure-white uppercase text-sm">Register Supplier ({suppliers.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="text" placeholder="Supplier Code *" value={supCode} onChange={(e) => setSupCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
            <input type="text" placeholder="Legal Supplier Name *" value={supName} onChange={(e) => setSupName(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
            <input type="text" placeholder="GSTIN (Optional)" value={supGstin} onChange={(e) => setSupGstin(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          </div>
          <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
            Add Supplier
          </button>
        </form>

        <form onSubmit={handleCreatePo} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <h2 className="font-headline-sm text-pure-white uppercase text-sm">Create Purchase Order</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select aria-label="PO Supplier" value={poSupCode} onChange={(e) => setPoSupCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
              {suppliers.map((s) => <option key={s.id} value={s.code}>{s.code} — {s.name}</option>)}
            </select>
            <select aria-label="PO Warehouse" value={poWhCode} onChange={(e) => setPoWhCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
              {warehouses.map((w) => <option key={w.id} value={w.code}>{w.code} — {w.name}</option>)}
            </select>
            <select aria-label="PO SKU" value={poSkuCode} onChange={(e) => setPoSkuCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
              {skus.map((k) => <option key={k.id} value={k.skuCode}>{k.skuCode} ({k.serialTracked ? 'VIN' : 'QTY'})</option>)}
            </select>
            <input type="number" min={1} aria-label="PO Quantity" placeholder="Qty" value={poQty} onChange={(e) => setPoQty(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
            <input type="number" min={0} aria-label="PO Unit Cost Paise" placeholder="Unit Cost (paise)" value={poUnitCost} onChange={(e) => setPoUnitCost(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          </div>
          <button type="submit" disabled={!poSupCode || !poWhCode || !poSkuCode} className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer disabled:opacity-40">
            Create Draft PO
          </button>
        </form>
      </div>

      <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Purchase Orders ({pos.length})</h2>
        <div className="space-y-2">
          {pos.map((po) => (
            <div key={po.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap justify-between items-center gap-2 text-xs">
              <div>
                <span className="font-mono text-primary">{po.poNumber}</span> · {po.supplierName} ·{' '}
                <span className="font-mono text-pure-white">{po.status}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-pure-white">{formatPaiseToInr(po.totalPaise)}</span>
                {po.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={async () => {
                      setError('');
                      try {
                        await erpApi.approvePurchaseOrder(po.id);
                        await load();
                        await openPo(po.id);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Unable to approve PO');
                      }
                    }}
                    className="px-3 py-1 rounded-full bg-primary text-deep-black text-[10px] font-badge-pill uppercase cursor-pointer"
                  >
                    Approve PO
                  </button>
                )}
                <button type="button" onClick={() => void openPo(po.id)} className="px-3 py-1 rounded-full border border-surface-border text-pure-white text-[10px] font-badge-pill uppercase cursor-pointer">
                  Inspect / GRN
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedPo && (
        <section className="p-5 rounded-2xl bg-surface-dark border border-primary/40 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <span className="font-mono text-xs text-primary">{selectedPo.order.poNumber}</span>
              <h2 className="font-headline-sm text-pure-white uppercase">
                {selectedPo.order.supplierName} · {selectedPo.order.status}
              </h2>
            </div>
            <button type="button" onClick={() => setSelectedPo(null)} className="px-3 py-1 rounded-full border border-surface-border text-xs text-telemetry-muted cursor-pointer">
              Close PO
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-deep-black text-telemetry-muted uppercase font-label-data">
                <tr>
                  <th className="px-3 py-2">SKU</th>
                  <th className="px-3 py-2">Ordered</th>
                  <th className="px-3 py-2">Received</th>
                  <th className="px-3 py-2">Legacy</th>
                  <th className="px-3 py-2">Accepted</th>
                  <th className="px-3 py-2">QC Hold</th>
                  <th className="px-3 py-2">Rejected</th>
                  <th className="px-3 py-2">Outstanding</th>
                  <th className="px-3 py-2">Invoiced</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {selectedPo.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 font-mono text-pure-white">{l.skuCode}</td>
                    <td className="px-3 py-2 font-mono">{l.orderedQty}</td>
                    <td className="px-3 py-2 font-mono">{l.receivedQty}</td>
                    <td className="px-3 py-2 font-mono text-telemetry-muted">{l.legacyReceivedQty}</td>
                    <td className="px-3 py-2 font-mono text-[#16A66A]">{l.acceptedQty}</td>
                    <td className="px-3 py-2 font-mono text-amber-300">{l.qcHoldQty}</td>
                    <td className="px-3 py-2 font-mono text-error">{l.rejectedQty}</td>
                    <td className="px-3 py-2 font-mono text-primary">{l.outstandingQty}</td>
                    <td className="px-3 py-2 font-mono">{l.invoicedQty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {['APPROVED', 'PARTIALLY_RECEIVED'].includes(selectedPo.order.status) && (
            <form onSubmit={handleCreateGrn} className="p-4 rounded-xl bg-deep-black border border-surface-border space-y-3">
              <h3 className="text-xs font-badge-pill uppercase text-pure-white">Receive Partial / Full GRN</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select aria-label="GRN PO Line" value={grnLineId} onChange={(e) => setGrnLineId(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white">
                  {selectedPo.lines.map((l) => (
                    <option key={l.id} value={l.id}>{l.skuCode} (Outstanding: {l.outstandingQty})</option>
                  ))}
                </select>
                <input type="text" required placeholder="Challan Number *" value={grnChallan} onChange={(e) => setGrnChallan(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
                <input type="number" min={1} aria-label="GRN Receive Qty" value={grnQty} onChange={(e) => handleGrnQtyChange(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
              </div>
              {activeGrnLine?.serialTracked && (
                <div className="space-y-2">
                  {serialDrafts.map((sd, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input type="text" required placeholder={`Unit ${idx + 1} VIN *`} value={sd.vin} onChange={(e) => setSerialDrafts((prev) => prev.map((r, i) => (i === idx ? { ...r, vin: e.target.value } : r)))} className="px-3 py-1.5 rounded-xl bg-surface-dark border border-surface-border text-xs font-mono text-pure-white" />
                      <input type="text" required placeholder={`Unit ${idx + 1} Motor Serial *`} value={sd.motorSerial} onChange={(e) => setSerialDrafts((prev) => prev.map((r, i) => (i === idx ? { ...r, motorSerial: e.target.value } : r)))} className="px-3 py-1.5 rounded-xl bg-surface-dark border border-surface-border text-xs font-mono text-pure-white" />
                      <input type="text" required placeholder={`Unit ${idx + 1} Battery Serial *`} value={sd.batterySerial} onChange={(e) => setSerialDrafts((prev) => prev.map((r, i) => (i === idx ? { ...r, batterySerial: e.target.value } : r)))} className="px-3 py-1.5 rounded-xl bg-surface-dark border border-surface-border text-xs font-mono text-pure-white" />
                    </div>
                  ))}
                </div>
              )}
              <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
                Submit GRN
              </button>
            </form>
          )}

          {selectedPo.grns.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-badge-pill uppercase text-pure-white">GRNs &amp; Incoming QC Queue ({selectedPo.grns.length})</h3>
                <input type="text" placeholder="QC remarks" value={qcRemarks} onChange={(e) => setQcRemarks(e.target.value)} className="px-3 py-1.5 rounded-full bg-deep-black border border-surface-border text-xs text-pure-white" />
              </div>
              {selectedPo.grns.map((g) => (
                <div key={g.id} className="p-3 rounded-xl bg-deep-black border border-surface-border space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-mono text-primary">{g.grnNumber}</span>
                    <span className="font-mono text-pure-white">Challan: {g.challanNumber} · {g.status}</span>
                  </div>
                  <div className="space-y-1.5">
                    {g.inspections.map((insp) => (
                      <div key={insp.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border/40 pt-1.5">
                        <span className="font-mono text-pure-white">
                          {insp.vin ? `${insp.vin} (${insp.skuCode})` : insp.skuCode} · <span className="text-primary">{insp.decision}</span>
                        </span>
                        {['PENDING', 'HOLD'].includes(insp.decision) && (
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => void handleQc(g.id, insp.id, 'PASS')} className="px-2.5 py-1 rounded-full bg-[#16A66A] text-deep-black text-[10px] font-badge-pill uppercase cursor-pointer">
                              QC Pass
                            </button>
                            {insp.decision === 'PENDING' && (
                              <button type="button" onClick={() => void handleQc(g.id, insp.id, 'HOLD')} className="px-2.5 py-1 rounded-full border border-amber-400/60 text-amber-300 text-[10px] font-badge-pill uppercase cursor-pointer">
                                QC Hold
                              </button>
                            )}
                            <button type="button" onClick={() => void handleQc(g.id, insp.id, 'FAIL')} className="px-2.5 py-1 rounded-full border border-red-400/60 text-red-300 text-[10px] font-badge-pill uppercase cursor-pointer">
                              QC Fail
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {['PARTIALLY_RECEIVED', 'RECEIVED', 'INVOICED'].includes(selectedPo.order.status) && (
            <form onSubmit={handleRegisterInvoice} className="p-4 rounded-xl bg-deep-black border border-surface-border space-y-3">
              <div>
                <h3 className="text-xs font-badge-pill uppercase text-pure-white">Register Supplier Invoice (3-Way Match)</h3>
                <p className="text-[11px] text-telemetry-muted mt-0.5">
                  Registrations record proposed (unreserved) GRN allocations and are revalidated under row locks on posting.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <select aria-label="Invoice GRN Line" value={invGrnLineId} onChange={(e) => setInvGrnLineId(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white">
                  <option value="">Select GRN Receipt Line *</option>
                  {selectedPo.grns.flatMap((g) =>
                    g.lines.map((gl) => (
                      <option key={gl.id} value={gl.id}>
                        {g.grnNumber} · {gl.skuCode} (Eligible: {gl.eligibleToInvoiceQty})
                      </option>
                    ))
                  )}
                </select>
                <input type="text" required placeholder="Supplier Invoice # *" value={invNumber} onChange={(e) => setInvNumber(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
                <input type="number" min={1} aria-label="Invoice Qty" value={invQty} onChange={(e) => setInvQty(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
                <input type="number" min={0} aria-label="Invoice Unit Cost Paise" value={invUnitCost} onChange={(e) => setInvUnitCost(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
                <input type="number" min={0} aria-label="Invoice Tax Bps" value={invTaxBps} onChange={(e) => setInvTaxBps(e.target.value)} className="px-3 py-2 rounded-xl bg-surface-dark border border-surface-border text-xs text-pure-white" />
              </div>
              <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
                Match &amp; Register Invoice
              </button>
            </form>
          )}

          {selectedPo.invoices.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-badge-pill uppercase text-pure-white">Supplier Invoices ({selectedPo.invoices.length})</h3>
              {selectedPo.invoices.map((si) => (
                <div key={si.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <span className="font-mono text-primary">{si.invoiceNumber}</span> · {formatPaiseToInr(si.totalPaise)} ·{' '}
                    <span className="font-mono text-pure-white">
                      {si.matchStatus === 'POSTED'
                        ? 'POSTED (CONFIRMED)'
                        : si.matchStatus === 'MATCHED'
                          ? 'MATCHED · PROPOSED (UNRESERVED)'
                          : si.matchStatus}
                    </span>
                    {si.varianceNotes && <p className="text-error text-[11px] mt-0.5">{si.varianceNotes}</p>}
                  </div>
                  {si.matchStatus === 'MATCHED' && (
                    <button
                      type="button"
                      onClick={async () => {
                        setError('');
                        try {
                          await erpApi.approveAndPostSupplierInvoice(si.id);
                          setStatus(`Posted invoice ${si.invoiceNumber} & cleared GRNI`);
                          await Promise.all([load(), openPo(selectedPo.order.id)]);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Unable to post supplier invoice');
                        }
                      }}
                      className="px-3 py-1 rounded-full bg-[#16A66A] text-deep-black text-[10px] font-badge-pill uppercase cursor-pointer"
                    >
                      Approve &amp; Clear GRNI
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border space-y-2">
          <h3 className="font-headline-sm text-pure-white uppercase text-sm">Recent GRNs ({grnLoadError ? 'Unavailable' : grns.length})</h3>
          {grnLoadError ? (
            <div role="alert" className="text-error text-xs">{grnLoadError}</div>
          ) : grns.slice(0, 6).map((g) => (
            <div key={g.id} className="flex justify-between border-b border-surface-border/40 pb-1">
              <span className="font-mono text-primary">{g.grnNumber}</span>
              <span className="text-telemetry-muted">{g.poNumber} · {g.status}</span>
            </div>
          ))}
        </div>
        <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border space-y-2">
          <h3 className="font-headline-sm text-pure-white uppercase text-sm">Supplier Invoices ({invoiceLoadError ? 'Unavailable' : supplierInvoices.length})</h3>
          {invoiceLoadError ? (
            <div role="alert" className="text-error text-xs">{invoiceLoadError}</div>
          ) : supplierInvoices.slice(0, 6).map((si) => (
            <div key={si.id} className="flex justify-between border-b border-surface-border/40 pb-1">
              <span className="font-mono text-primary">{si.invoiceNumber}</span>
              <span className="text-telemetry-muted">
                {formatPaiseToInr(si.totalPaise)} ·{' '}
                {si.matchStatus === 'POSTED'
                  ? 'POSTED (CONFIRMED)'
                  : si.matchStatus === 'MATCHED'
                    ? 'MATCHED · PROPOSED'
                    : si.matchStatus}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
