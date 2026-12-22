'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  erpApi,
  formatPaiseToInr,
  type InceptionExpenseView,
  type InceptionSummaryView,
} from '@/lib/api/endpoints/erp';

export default function ErpInceptionPage() {
  const [summary, setSummary] = useState<InceptionSummaryView | null>(null);
  const [expenses, setExpenses] = useState<InceptionExpenseView[]>([]);
  const [capital, setCapital] = useState<Array<{ id: string; entryNumber: string; entryDate: string; capitalType: string; sourceName: string; amountPaise: number }>>([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vendorName, setVendorName] = useState('');
  const [description, setDescription] = useState('');
  const [costCentreCode, setCostCentreCode] = useState('WEB_INFRA');
  const [amountRupees, setAmountRupees] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('VERIFIED_EVIDENCE');

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, e, c] = await Promise.all([
        erpApi.getInceptionSummary(),
        erpApi.listInceptionExpenses(),
        erpApi.listCapital(),
      ]);
      setSummary(s);
      setExpenses(e);
      setCapital(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inception ledger');
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void load();
    });
    return () => cancelAnimationFrame(id);
  }, [load]);

  async function handleRecordExpense(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    const paise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(paise) || paise <= 0 || !vendorName.trim() || !invoiceRef.trim()) {
      setError('Vendor, invoice reference, and positive INR amount are required.');
      return;
    }
    try {
      const created = await erpApi.recordInceptionExpense({
        expenseDate,
        vendorName: vendorName.trim(),
        description: description.trim() || 'Project expenditure',
        category: costCentreCode,
        costCentreCode,
        amountPaise: paise,
        paymentSource: 'Founder / Bank',
        invoiceRef: invoiceRef.trim(),
        verificationStatus,
        postToLedger: true,
        expenseAccountCode: costCentreCode === 'WEB_INFRA' ? '5100' : '5150',
      });
      setStatus(`Recorded ${created.entryNumber} (${created.verificationStatus})`);
      setVendorName('');
      setDescription('');
      setAmountRupees('');
      setInvoiceRef('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record expenditure');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
          Startup &amp; Project Expenditure // From Inception
        </span>
        <h1 className="font-headline-lg text-pure-white uppercase mt-1">
          Inception Costing &amp; Capital Tracker
        </h1>
      </div>

      {error && <div role="alert" className="p-3 rounded-xl bg-error/10 border border-error/40 text-xs text-error">{error}</div>}
      {status && <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/40 text-xs text-primary">{status}</div>}

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Total Recorded Inception Spend</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{formatPaiseToInr(summary.totalRecordedExpenditurePaise)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Verified with Evidence</span>
            <div className="font-headline-sm text-lg text-primary mt-1">{formatPaiseToInr(summary.verifiedExpenditurePaise)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Startup Capital Injected</span>
            <div className="font-headline-sm text-lg text-primary mt-1">{formatPaiseToInr(summary.totalCapitalInjectedPaise)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Loans / Advances</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{formatPaiseToInr(summary.totalLoansPaise)}</div>
          </div>
        </div>
      )}

      <form onSubmit={handleRecordExpense} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Record Historical or New Project Expenditure</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="Vendor (e.g. Hostinger, MCA)" value={vendorName} onChange={(e) => setVendorName(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="Invoice / Receipt Ref" value={invoiceRef} onChange={(e) => setInvoiceRef(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <select value={costCentreCode} onChange={(e) => setCostCentreCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
            <option value="WEB_INFRA">Website &amp; Cloud Infrastructure</option>
            <option value="PLATFORM_DEV">Platform Development</option>
            <option value="VEHICLE_ENG">Vehicle Engineering</option>
            <option value="MARKETING">Brand &amp; Marketing</option>
            <option value="SALES_OPS">Sales &amp; Network Expansion</option>
          </select>
          <select value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
            <option value="VERIFIED_EVIDENCE">Verified from Supporting Evidence</option>
            <option value="OWNER_CONFIRMED">Owner-Confirmed (Pending Proof)</option>
            <option value="AWAITING_RECONCILIATION">Awaiting Reconciliation</option>
          </select>
          <input type="number" step="0.01" placeholder="Amount (INR)" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
        </div>
        <input type="text" placeholder="Expenditure description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
        <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
          Record &amp; Post Expenditure
        </button>
      </form>

      <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Inception Expenditure Ledger ({expenses.length})</h2>
        {expenses.length === 0 ? (
          <p className="text-xs text-telemetry-muted">No historical or startup expenditures recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {expenses.map((ex) => (
              <div key={ex.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-primary">{ex.entryNumber}</span> · <span className="text-pure-white">{ex.vendorName}</span> · {ex.description}
                  <span className="text-telemetry-muted ml-2">({ex.expenseDate} · {ex.costCentreCode} · {ex.verificationStatus})</span>
                </div>
                <span className="font-mono text-pure-white">{formatPaiseToInr(ex.amountPaise)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Startup Capital Injections ({capital.length})</h2>
        {capital.length === 0 ? (
          <p className="text-xs text-telemetry-muted">No capital or loan entries recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {capital.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex justify-between text-xs">
                <span><span className="font-mono text-primary">{c.entryNumber}</span> · {c.capitalType} · {c.sourceName} ({c.entryDate})</span>
                <span className="font-mono text-primary">{formatPaiseToInr(c.amountPaise)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
