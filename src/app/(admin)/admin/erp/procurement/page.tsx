'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  erpApi,
  formatPaiseToInr,
  type InvoiceView,
  type PurchaseOrderView,
  type SupplierView,
} from '@/lib/api/endpoints/erp';

export default function ErpProcurementPage() {
  const [suppliers, setSuppliers] = useState<SupplierView[]>([]);
  const [pos, setPos] = useState<PurchaseOrderView[]>([]);
  const [invoices, setInvoices] = useState<InvoiceView[]>([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const [supCode, setSupCode] = useState('');
  const [supName, setSupName] = useState('');
  const [supGstin, setSupGstin] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, p, i] = await Promise.all([
        erpApi.listSuppliers(),
        erpApi.listPurchaseOrders(),
        erpApi.listInvoices(),
      ]);
      setSuppliers(s);
      setPos(p);
      setInvoices(i);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load procurement & invoices');
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void load();
    });
    return () => cancelAnimationFrame(id);
  }, [load]);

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

  return (
    <div className="space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
          Procurement, Suppliers &amp; Invoicing // Ledger-Linked
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase mt-1">
          Suppliers, Purchase Orders &amp; Invoices
        </h1>
      </div>

      {error && <div role="alert" className="p-3 rounded-xl bg-error/10 border border-error/40 text-xs text-error">{error}</div>}
      {status && <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/40 text-xs text-primary">{status}</div>}

      <form onSubmit={handleCreateSupplier} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Register Supplier</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" placeholder="Supplier Code (e.g. SUP-OD-01)" value={supCode} onChange={(e) => setSupCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="Legal Supplier Name" value={supName} onChange={(e) => setSupName(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="GSTIN (Optional)" value={supGstin} onChange={(e) => setSupGstin(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
        </div>
        <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
          Add Supplier
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <h2 className="font-headline-sm text-pure-white uppercase text-sm">Purchase Orders ({pos.length})</h2>
          {pos.length === 0 ? (
            <p className="text-xs text-telemetry-muted">No purchase orders created yet ({suppliers.length} suppliers registered).</p>
          ) : (
            <div className="space-y-2">
              {pos.map((po) => (
                <div key={po.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <span className="font-mono text-primary">{po.poNumber}</span> · {po.supplierName} ({po.status})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-pure-white">{formatPaiseToInr(po.totalPaise)}</span>
                    {po.status === 'DRAFT' && (
                      <button type="button" onClick={async () => { await erpApi.approvePurchaseOrder(po.id); await load(); }} className="px-2.5 py-1 rounded-full bg-primary text-deep-black text-[10px] uppercase cursor-pointer">
                        Approve
                      </button>
                    )}
                    {po.status === 'APPROVED' && (
                      <button type="button" onClick={async () => { await erpApi.receivePurchaseOrder(po.id); await load(); }} className="px-2.5 py-1 rounded-full bg-secondary-container text-pure-white text-[10px] uppercase cursor-pointer">
                        Receive Goods
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
          <h2 className="font-headline-sm text-pure-white uppercase text-sm">Sales &amp; Purchase Invoices ({invoices.length})</h2>
          {invoices.length === 0 ? (
            <p className="text-xs text-telemetry-muted">No invoices posted yet.</p>
          ) : (
            <div className="space-y-2">
              {invoices.map((inv) => (
                <div key={inv.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <span className="font-mono text-primary">{inv.invoiceNumber}</span> · {inv.invoiceType} · {inv.partyName} ({inv.status})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-pure-white">{formatPaiseToInr(inv.totalPaise)}</span>
                    {inv.status !== 'PAID' && inv.status !== 'VOID' && (
                      <button type="button" onClick={async () => { await erpApi.recordInvoicePayment(inv.id, inv.totalPaise - inv.paidPaise); await load(); }} className="px-2.5 py-1 rounded-full border border-primary text-primary text-[10px] uppercase cursor-pointer">
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
