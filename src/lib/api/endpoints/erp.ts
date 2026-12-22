import { apiRequest } from '../client';

export interface ErpOverview {
  revenuePaise: number;
  expensesPaise: number;
  netProfitPaise: number;
  cashAndBankPaise: number;
  accountsReceivablePaise: number;
  accountsPayablePaise: number;
  inventoryValuationPaise: number;
  lowStockSkuCount: number;
  inceptionExpenditurePaise: number;
  startupCapitalPaise: number;
  accountingBalanced: boolean;
  inventoryBalanced: boolean;
}

export interface ChartAccountView {
  id: string;
  code: string;
  name: string;
  accountType: string;
  subType: string;
  normalBalance: string;
  isSystem: boolean;
  active: boolean;
}

export interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebitPaise: number;
  totalCreditPaise: number;
  netBalancePaise: number;
}

export interface TrialBalanceReport {
  totalDebitsPaise: number;
  totalCreditsPaise: number;
  balanced: boolean;
  rows: TrialBalanceRow[];
}

export interface ProfitLossReport {
  totalRevenuePaise: number;
  cogsPaise: number;
  grossProfitPaise: number;
  operatingExpensesPaise: number;
  netProfitPaise: number;
  incomeRows: TrialBalanceRow[];
  expenseRows: TrialBalanceRow[];
}

export interface BalanceSheetReport {
  totalAssetsPaise: number;
  totalLiabilitiesPaise: number;
  totalEquityPaise: number;
  currentPeriodNetProfitPaise: number;
  balanced: boolean;
  assetRows: TrialBalanceRow[];
  liabilityRows: TrialBalanceRow[];
  equityRows: TrialBalanceRow[];
}

export interface CashFlowReport {
  operatingCashFlowPaise: number;
  investingCashFlowPaise: number;
  financingCashFlowPaise: number;
  netCashChangePaise: number;
  closingCashAndBankPaise: number;
}

export interface ReconciliationReport {
  allPassed?: boolean;
  balanced?: boolean;
  checks: Array<{ checkName: string; passed: boolean; details: string }>;
}

export interface JournalEntryView {
  id: string;
  journalNumber: string;
  postingDate: string;
  periodCode: string;
  sourceType: string;
  reference?: string;
  description: string;
  status: string;
  lines: Array<{
    id: string;
    accountCode: string;
    accountName: string;
    debitPaise: number;
    creditPaise: number;
  }>;
}

export interface InceptionSummaryView {
  totalRecordedExpenditurePaise: number;
  verifiedExpenditurePaise: number;
  ownerConfirmedPaise: number;
  awaitingReconciliationPaise: number;
  totalCapitalInjectedPaise: number;
  totalLoansPaise: number;
  accountingNetProfitPaise: number;
  closingCashAndBankPaise: number;
}

export interface InceptionExpenseView {
  id: string;
  entryNumber: string;
  expenseDate: string;
  vendorName: string;
  description: string;
  category: string;
  costCentreCode: string;
  amountPaise: number;
  paymentSource: string;
  invoiceRef: string;
  verificationStatus: string;
}

export interface StockBalanceView {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  category: string;
  onHandQty: number;
  reservedQty: number;
  damagedQty: number;
  availableQty: number;
  valuationPaise: number;
  lowStock: boolean;
}

export interface WarehouseView {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  warehouseType: string;
  active: boolean;
}

export interface SkuView {
  id: string;
  skuCode: string;
  name: string;
  category: string;
  unitCostPaise: number;
  sellingPricePaise: number;
  reorderThreshold: number;
}

export interface SupplierView {
  id: string;
  code: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  gstin?: string;
  paymentTermsDays: number;
  status: string;
}

export interface PurchaseOrderView {
  id: string;
  poNumber: string;
  supplierName: string;
  warehouseCode: string;
  status: string;
  totalPaise: number;
  taxPaise: number;
}

export interface InvoiceView {
  id: string;
  invoiceNumber: string;
  invoiceType: string;
  partyType: string;
  partyName: string;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  status: string;
  dueDate: string;
}

export interface DistributorView {
  id: string;
  code: string;
  name: string;
  territoryState: string;
  territoryDistricts: string;
  contactEmail?: string;
  phone?: string;
  creditLimitPaise: number;
  active: boolean;
}

export function formatPaiseToInr(paise: number): string {
  const rupees = (paise || 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(rupees);
}

export const erpApi = {
  getOverview: () => apiRequest<ErpOverview>('/erp/overview'),
  listAccounts: () => apiRequest<ChartAccountView[]>('/erp/accounting/accounts'),
  listJournals: () => apiRequest<JournalEntryView[]>('/erp/accounting/journals?limit=50'),
  postJournal: (body: {
    postingDate: string;
    sourceType: string;
    reference?: string;
    description: string;
    lines: Array<{ accountCode: string; debitPaise: number; creditPaise: number; costCentreCode?: string; description?: string }>;
  }) => apiRequest<JournalEntryView>('/erp/accounting/journals', { method: 'POST', body }),
  reverseJournal: (id: string, reason: string) =>
    apiRequest<JournalEntryView>(`/erp/accounting/journals/${encodeURIComponent(id)}/reverse?reason=${encodeURIComponent(reason)}`, { method: 'POST' }),
  getTrialBalance: () => apiRequest<TrialBalanceReport>('/erp/accounting/trial-balance'),
  getProfitLoss: () => apiRequest<ProfitLossReport>('/erp/accounting/profit-loss'),
  getBalanceSheet: () => apiRequest<BalanceSheetReport>('/erp/accounting/balance-sheet'),
  getCashFlow: () => apiRequest<CashFlowReport>('/erp/accounting/cash-flow'),
  reconcileAccounting: () => apiRequest<ReconciliationReport>('/erp/accounting/reconcile'),

  getInceptionSummary: () => apiRequest<InceptionSummaryView>('/erp/inception/summary'),
  listInceptionExpenses: () => apiRequest<InceptionExpenseView[]>('/erp/inception/expenditures'),
  recordInceptionExpense: (body: Record<string, unknown>) =>
    apiRequest<InceptionExpenseView>('/erp/inception/expenditures', { method: 'POST', body }),
  listCapital: () => apiRequest<Array<{ id: string; entryNumber: string; entryDate: string; capitalType: string; sourceName: string; amountPaise: number; notes?: string }>>('/erp/inception/capital'),
  recordCapital: (body: Record<string, unknown>) =>
    apiRequest<unknown>('/erp/inception/capital', { method: 'POST', body }),
  listBudgets: () => apiRequest<Array<{ id: string; budgetName: string; periodCode: string; costCentreCode: string; accountCode: string; scenario: string; budgetPaise: number; actualPaise: number; variancePaise: number; isForecastEstimate: boolean }>>('/erp/inception/budgets'),

  listWarehouses: () => apiRequest<WarehouseView[]>('/erp/inventory/warehouses'),
  listSkus: () => apiRequest<SkuView[]>('/erp/inventory/skus'),
  createSku: (body: Record<string, unknown>) => apiRequest<SkuView>('/erp/inventory/skus', { method: 'POST', body }),
  listStockBalances: () => apiRequest<StockBalanceView[]>('/erp/inventory/balances'),
  recordStockMovement: (body: Record<string, unknown>) =>
    apiRequest<StockBalanceView>('/erp/inventory/movements', { method: 'POST', body }),
  transferStock: (body: Record<string, unknown>) =>
    apiRequest<null>('/erp/inventory/transfers', { method: 'POST', body }),
  reconcileInventory: () => apiRequest<ReconciliationReport>('/erp/inventory/reconcile'),

  listSuppliers: () => apiRequest<SupplierView[]>('/erp/operations/suppliers'),
  createSupplier: (body: Record<string, unknown>) =>
    apiRequest<SupplierView>('/erp/operations/suppliers', { method: 'POST', body }),
  listPurchaseOrders: () => apiRequest<PurchaseOrderView[]>('/erp/operations/purchase-orders'),
  createPurchaseOrder: (body: Record<string, unknown>) =>
    apiRequest<PurchaseOrderView>('/erp/operations/purchase-orders', { method: 'POST', body }),
  approvePurchaseOrder: (id: string) =>
    apiRequest<PurchaseOrderView>(`/erp/operations/purchase-orders/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
  receivePurchaseOrder: (id: string) =>
    apiRequest<PurchaseOrderView>(`/erp/operations/purchase-orders/${encodeURIComponent(id)}/receive`, { method: 'POST' }),

  listInvoices: () => apiRequest<InvoiceView[]>('/erp/operations/invoices'),
  createInvoice: (body: Record<string, unknown>) =>
    apiRequest<InvoiceView>('/erp/operations/invoices', { method: 'POST', body }),
  recordInvoicePayment: (id: string, amountPaise: number) =>
    apiRequest<InvoiceView>(`/erp/operations/invoices/${encodeURIComponent(id)}/payments`, {
      method: 'POST',
      body: { amountPaise, paymentAccountCode: '1020' },
    }),
  listDistributors: () => apiRequest<DistributorView[]>('/erp/operations/distributors'),
  getMyDistributor: () => apiRequest<DistributorView>('/erp/distributor/me'),
};
