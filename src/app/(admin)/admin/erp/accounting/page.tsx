'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  erpApi,
  formatPaiseToInr,
  type BalanceSheetReport,
  type CashFlowReport,
  type ChartAccountView,
  type JournalEntryView,
  type ProfitLossReport,
  type ReconciliationReport,
  type TrialBalanceReport,
} from '@/lib/api/endpoints/erp';

export default function ErpAccountingPage() {
  const [accounts, setAccounts] = useState<ChartAccountView[]>([]);
  const [journals, setJournals] = useState<JournalEntryView[]>([]);
  const [tb, setTb] = useState<TrialBalanceReport | null>(null);
  const [pl, setPl] = useState<ProfitLossReport | null>(null);
  const [bs, setBs] = useState<BalanceSheetReport | null>(null);
  const [cf, setCf] = useState<CashFlowReport | null>(null);
  const [rec, setRec] = useState<ReconciliationReport | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const [postingDate, setPostingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [debitCode, setDebitCode] = useState('5150');
  const [creditCode, setCreditCode] = useState('1020');
  const [amountRupees, setAmountRupees] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [a, j, t, p, b, c, r] = await Promise.all([
        erpApi.listAccounts(),
        erpApi.listJournals(),
        erpApi.getTrialBalance(),
        erpApi.getProfitLoss(),
        erpApi.getBalanceSheet(),
        erpApi.getCashFlow(),
        erpApi.reconcileAccounting(),
      ]);
      setAccounts(a);
      setJournals(j);
      setTb(t);
      setPl(p);
      setBs(b);
      setCf(c);
      setRec(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load accounting ledger');
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadAll();
    });
    return () => cancelAnimationFrame(id);
  }, [loadAll]);

  async function handlePostJournal(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    const paise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(paise) || paise <= 0 || !description.trim()) {
      setError('Enter a valid positive INR amount and description.');
      return;
    }
    try {
      const je = await erpApi.postJournal({
        postingDate,
        sourceType: 'MANUAL',
        description: description.trim(),
        lines: [
          { accountCode: debitCode, debitPaise: paise, creditPaise: 0, description: description.trim() },
          { accountCode: creditCode, debitPaise: 0, creditPaise: paise, description: description.trim() },
        ],
      });
      setStatus(`Posted balanced journal ${je.journalNumber}`);
      setDescription('');
      setAmountRupees('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post journal');
    }
  }

  function exportTrialBalanceCsv() {
    if (!tb) return;
    const header = 'Code,Account,Type,Debit(INR),Credit(INR),Net(INR)\n';
    const rows = tb.rows
      .map((r) => `${r.accountCode},"${r.accountName}",${r.accountType},${(r.totalDebitPaise / 100).toFixed(2)},${(r.totalCreditPaise / 100).toFixed(2)},${(r.netBalancePaise / 100).toFixed(2)}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heroine-ev-trial-balance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-badge-pill text-badge-pill uppercase text-primary tracking-widest">
            Finance / Accountant Portal // Double-Entry Bookkeeping
          </span>
          <h1 className="font-headline-lg text-pure-white uppercase mt-1">
            General Ledger &amp; Financial Statements
          </h1>
        </div>
        <button
          type="button"
          onClick={exportTrialBalanceCsv}
          className="px-4 py-2 rounded-full border border-surface-border text-xs font-badge-pill uppercase text-pure-white hover:border-primary cursor-pointer"
        >
          Export Trial Balance CSV
        </button>
      </div>

      {error && <div role="alert" className="p-3 rounded-xl bg-error/10 border border-error/40 text-xs text-error">{error}</div>}
      {status && <div role="status" className="p-3 rounded-xl bg-primary/10 border border-primary/40 text-xs text-primary">{status}</div>}

      {pl && bs && cf && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">P&amp;L Net Profit / (Loss)</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{formatPaiseToInr(pl.netProfitPaise)}</div>
            <p className="text-[11px] text-telemetry-muted mt-1">Rev: {formatPaiseToInr(pl.totalRevenuePaise)}</p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Balance Sheet Assets</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{formatPaiseToInr(bs.totalAssetsPaise)}</div>
            <p className="text-[11px] text-primary mt-1">{bs.balanced ? 'Equation Balanced' : 'Imbalance'}</p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Closing Cash &amp; Bank</span>
            <div className="font-headline-sm text-lg text-primary mt-1">{formatPaiseToInr(cf.closingCashAndBankPaise)}</div>
            <p className="text-[11px] text-telemetry-muted mt-1">Financing: {formatPaiseToInr(cf.financingCashFlowPaise)}</p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-dark border border-surface-border">
            <span className="text-[11px] font-label-data uppercase text-telemetry-muted">Ledger Reconciliation</span>
            <div className="font-headline-sm text-lg text-pure-white mt-1">{rec?.allPassed ? 'ALL PASSED' : 'PENDING'}</div>
            <p className="text-[11px] text-telemetry-muted mt-1">{rec?.checks.length || 0} automated checks</p>
          </div>
        </div>
      )}

      <form onSubmit={handlePostJournal} className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-4">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Post Balanced Double-Entry Journal</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input type="date" value={postingDate} onChange={(e) => setPostingDate(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <select value={debitCode} onChange={(e) => setDebitCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
            {accounts.map((a) => <option key={a.code} value={a.code}>Dr {a.code} · {a.name}</option>)}
          </select>
          <select value={creditCode} onChange={(e) => setCreditCode(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white">
            {accounts.map((a) => <option key={a.code} value={a.code}>Cr {a.code} · {a.name}</option>)}
          </select>
          <input type="number" step="0.01" placeholder="Amount (INR)" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
          <input type="text" placeholder="Journal description" value={description} onChange={(e) => setDescription(e.target.value)} className="px-3 py-2 rounded-xl bg-deep-black border border-surface-border text-xs text-pure-white" />
        </div>
        <button type="submit" className="px-5 py-2 rounded-full bg-primary text-deep-black font-badge-pill text-xs uppercase cursor-pointer">
          Post Journal Entry
        </button>
      </form>

      {tb && (
        <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border overflow-x-auto">
          <h2 className="font-headline-sm text-pure-white uppercase text-sm mb-3">
            Trial Balance (Dr {formatPaiseToInr(tb.totalDebitsPaise)} / Cr {formatPaiseToInr(tb.totalCreditsPaise)})
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="text-telemetry-muted border-b border-surface-border uppercase">
              <tr>
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Account</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3 text-right">Debit</th>
                <th className="py-2 pr-3 text-right">Credit</th>
                <th className="py-2 text-right">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/50 text-pure-white">
              {tb.rows.map((r) => (
                <tr key={r.accountCode}>
                  <td className="py-2 pr-3 font-mono text-primary">{r.accountCode}</td>
                  <td className="py-2 pr-3">{r.accountName}</td>
                  <td className="py-2 pr-3 text-telemetry-muted">{r.accountType}</td>
                  <td className="py-2 pr-3 text-right font-mono">{formatPaiseToInr(r.totalDebitPaise)}</td>
                  <td className="py-2 pr-3 text-right font-mono">{formatPaiseToInr(r.totalCreditPaise)}</td>
                  <td className="py-2 text-right font-mono">{formatPaiseToInr(r.netBalancePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="p-5 rounded-2xl bg-surface-dark border border-surface-border space-y-3">
        <h2 className="font-headline-sm text-pure-white uppercase text-sm">Recent Posted Journals ({journals.length})</h2>
        {journals.length === 0 ? (
          <p className="text-xs text-telemetry-muted">No journal entries posted yet.</p>
        ) : (
          <div className="space-y-2">
            {journals.map((j) => (
              <div key={j.id} className="p-3 rounded-xl bg-deep-black border border-surface-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-primary">{j.journalNumber}</span> · <span className="text-pure-white">{j.description}</span>
                  <span className="text-telemetry-muted ml-2">({j.postingDate} · {j.status})</span>
                </div>
                {j.status === 'POSTED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await erpApi.reverseJournal(j.id, 'Manual reversal');
                      await loadAll();
                    }}
                    className="px-3 py-1 rounded-full border border-surface-border text-[10px] uppercase text-telemetry-muted hover:text-pure-white cursor-pointer"
                  >
                    Reverse
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
