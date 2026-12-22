'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { erpApi, formatPaiseToInr, type ErpOverview } from '@/lib/api/endpoints/erp';

export default function ErpExecutiveOverviewPage() {
  const [data, setData] = useState<ErpOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await erpApi.getOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load ERP overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void load();
    });
    return () => cancelAnimationFrame(id);
  }, [load]);

  const cards = data
    ? [
        { label: 'Operating Revenue (Ledger)', value: formatPaiseToInr(data.revenuePaise), accent: 'text-primary' },
        { label: 'COGS & Operating Expenses', value: formatPaiseToInr(data.expensesPaise), accent: 'text-pure-white' },
        { label: 'Net Profit / (Loss)', value: formatPaiseToInr(data.netProfitPaise), accent: data.netProfitPaise >= 0 ? 'text-primary' : 'text-error' },
        { label: 'Cash & Bank Balances', value: formatPaiseToInr(data.cashAndBankPaise), accent: 'text-pure-white' },
        { label: 'Accounts Receivable (Open)', value: formatPaiseToInr(data.accountsReceivablePaise), accent: 'text-primary' },
        { label: 'Accounts Payable (Open)', value: formatPaiseToInr(data.accountsPayablePaise), accent: 'text-secondary' },
        { label: 'Inventory Valuation', value: formatPaiseToInr(data.inventoryValuationPaise), accent: 'text-pure-white' },
        { label: 'Low-Stock SKU Alerts', value: String(data.lowStockSkuCount), accent: data.lowStockSkuCount > 0 ? 'text-error' : 'text-primary' },
        { label: 'Inception Expenditure', value: formatPaiseToInr(data.inceptionExpenditurePaise), accent: 'text-pure-white' },
        { label: 'Startup Capital Injected', value: formatPaiseToInr(data.startupCapitalPaise), accent: 'text-primary' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
            Owner / Super Admin // Live Ledger ERP
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">
            Executive Business &amp; Financial Overview
          </h1>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary cursor-pointer"
        >
          Refresh Ledger
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-error/10 border border-error/40 text-sm text-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 rounded-2xl bg-surface-dark border border-surface-border text-sm text-telemetry-muted">
          Loading live ledger and inventory telemetry...
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {cards.map((c) => (
              <div key={c.label} className="p-4 rounded-2xl bg-surface-dark border border-surface-border space-y-1">
                <span className="text-[11px] font-label-data uppercase text-telemetry-muted block">
                  {c.label}
                </span>
                <div className={`font-headline-sm text-lg ${c.accent}`}>{c.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border flex items-center justify-between">
              <div>
                <span className="text-xs font-label-data uppercase text-telemetry-muted">Double-Entry Reconciliation</span>
                <p className="text-sm text-pure-white mt-1">
                  {data.accountingBalanced ? 'Balanced: Trial Balance & Balance Sheet verified' : 'Attention: Accounting imbalance detected'}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-badge-pill uppercase ${data.accountingBalanced ? 'bg-primary/20 text-primary' : 'bg-error/20 text-error'}`}>
                {data.accountingBalanced ? 'BALANCED' : 'EXCEPTION'}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border flex items-center justify-between">
              <div>
                <span className="text-xs font-label-data uppercase text-telemetry-muted">Inventory Ledger Reconciliation</span>
                <p className="text-sm text-pure-white mt-1">
                  {data.inventoryBalanced ? 'Balanced: Stock balances match immutable movements' : 'Attention: Inventory movement mismatch'}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-badge-pill uppercase ${data.inventoryBalanced ? 'bg-primary/20 text-primary' : 'bg-error/20 text-error'}`}>
                {data.inventoryBalanced ? 'BALANCED' : 'EXCEPTION'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Accounting & Statements', href: '/admin/erp/accounting', desc: 'COA, Journals, P&L, Balance Sheet & Cash Flow' },
              { title: 'Startup Inception Costs', href: '/admin/erp/inception', desc: 'Historical expenditure, capital & budgets' },
              { title: 'Warehouse Inventory', href: '/admin/erp/inventory', desc: 'SKUs, atomic stock movements & transfers' },
              { title: 'Procurement & Invoices', href: '/admin/erp/procurement', desc: 'Suppliers, POs, goods receipt & AR/AP' },
            ].map((nav) => (
              <Link
                key={nav.href}
                href={nav.href}
                className="p-5 rounded-2xl bg-surface-dark border border-surface-border hover:border-primary transition-colors block space-y-1.5"
              >
                <div className="font-headline-sm text-pure-white uppercase text-sm">{nav.title}</div>
                <p className="text-xs text-telemetry-muted">{nav.desc}</p>
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
