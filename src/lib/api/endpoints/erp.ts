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
  discrepancies?: string[];
}

export interface PurchaseOrderLineView {
  id: string;
  poId: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  serialTracked: boolean;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  qcHoldQty: number;
  rejectedQty: number;
  invoicedQty: number;
  outstandingQty: number;
  replacementDueQty: number;
  unitCostPaise: number;
  taxRateBps: number;
}

export interface GrnLineView {
  id: string;
  grnId: string;
  poLineId: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  serialTracked: boolean;
  receivedQty: number;
  acceptedQty: number;
  qcHoldQty: number;
  explicitHoldQty: number;
  rejectedQty: number;
  invoicedQty: number;
  eligibleToInvoiceQty: number;
  unitCostPaise: number;
  taxRateBps: number;
}

export interface GrnQcInspectionView {
  id: string;
  grnId: string;
  grnLineId: string;
  vehicleUnitId?: string | null;
  vin?: string | null;
  skuId: string;
  skuCode: string;
  decision: string;
  defectCode?: string | null;
  remarks?: string | null;
  inspectedAt?: string | null;
}

export interface GrnView {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseCode: string;
  challanNumber: string;
  shipmentRef?: string | null;
  status: string;
  notes?: string | null;
  receivedAt: string;
  lines: GrnLineView[];
  inspections: GrnQcInspectionView[];
}

export interface SupplierInvoiceView {
  id: string;
  supplierId: string;
  supplierName: string;
  poId: string;
  poNumber: string;
  invoiceNumber: string;
  invoiceDate: string;
  subtotalPaise: number;
  taxPaise: number;
  freightPaise: number;
  discountPaise: number;
  totalPaise: number;
  matchStatus: string;
  varianceNotes?: string | null;
  journalEntryId?: string | null;
  createdAt: string;
}

export interface PurchaseOrderDetailView {
  order: PurchaseOrderView;
  lines: PurchaseOrderLineView[];
  grns: GrnView[];
  invoices: SupplierInvoiceView[];
}

export interface ProcurementReconciliationView {
  purchaseOrderCount: number;
  grnCount: number;
  pendingQcCount: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  totalAcceptedQty: number;
  totalQcHoldQty: number;
  totalRejectedQty: number;
  totalLegacyReceivedQty?: number;
  totalInvoicedQty: number;
  inventoryAssetDebitPaise: number;
  grniCreditPaise: number;
  grniDebitPaise: number;
  grniNetBalancePaise: number;
  apPostedCreditPaise: number;
  balanced: boolean;
  discrepancies: string[];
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
  taxRateBps?: number;
  serialTracked?: boolean;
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
  getPurchaseOrderDetail: (poId: string) =>
    apiRequest<PurchaseOrderDetailView>(`/erp/procurement/purchase-orders/${encodeURIComponent(poId)}`),
  listGrns: () => apiRequest<GrnView[]>('/erp/procurement/grns'),
  createGrn: (poId: string, body: Record<string, unknown>) =>
    apiRequest<GrnView>(`/erp/procurement/purchase-orders/${encodeURIComponent(poId)}/grns`, { method: 'POST', body }),
  inspectGrnItem: (grnId: string, body: { inspectionId: string; decision: 'PASS' | 'HOLD' | 'FAIL'; defectCode?: string | null; remarks: string; checklistJson?: string | null }) =>
    apiRequest<GrnView>(`/erp/procurement/grns/${encodeURIComponent(grnId)}/qc`, { method: 'POST', body }),
  listSupplierInvoices: () => apiRequest<SupplierInvoiceView[]>('/erp/procurement/supplier-invoices'),
  registerSupplierInvoice: (body: Record<string, unknown>) =>
    apiRequest<SupplierInvoiceView>('/erp/procurement/supplier-invoices', { method: 'POST', body }),
  approveAndPostSupplierInvoice: (invoiceId: string) =>
    apiRequest<SupplierInvoiceView>(`/erp/procurement/supplier-invoices/${encodeURIComponent(invoiceId)}/approve-post`, { method: 'POST' }),
  getProcurementReconciliation: () =>
    apiRequest<ProcurementReconciliationView>('/erp/procurement/reconciliation'),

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

  listSerializedVehicles: (params: {
    q?: string;
    warehouseCode?: string;
    model?: string;
    inventoryStatus?: string;
    qualityStatus?: string;
    page?: number;
    size?: number;
  } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<{ items: SerializedVehicleView[]; page: number; size: number; totalItems: number; totalPages: number }>(
      `/erp/inventory/vehicles${suffix}`
    );
  },
  getSerializedVehicleDetail: (id: string) =>
    apiRequest<SerializedVehicleDetailView>(`/erp/inventory/vehicles/${encodeURIComponent(id)}`),
  registerSerializedVehicle: (body: Record<string, unknown>) =>
    apiRequest<SerializedVehicleView>('/erp/inventory/vehicles', { method: 'POST', body }),
  transferSerializedVehicle: (id: string, body: Record<string, unknown>) =>
    apiRequest<SerializedVehicleView>(`/erp/inventory/vehicles/${encodeURIComponent(id)}/transfer`, {
      method: 'POST',
      body,
    }),
  qualityActionSerializedVehicle: (id: string, body: Record<string, unknown>) =>
    apiRequest<SerializedVehicleView>(`/erp/inventory/vehicles/${encodeURIComponent(id)}/quality`, {
      method: 'POST',
      body,
    }),
  transitionSerializedVehicleStatus: (id: string, body: Record<string, unknown>) =>
    apiRequest<SerializedVehicleView>(`/erp/inventory/vehicles/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body,
    }),
  swapSerializedVehicleComponent: (id: string, body: Record<string, unknown>) =>
    apiRequest<SerializedVehicleView>(`/erp/inventory/vehicles/${encodeURIComponent(id)}/components/swap`, {
      method: 'POST',
      body,
    }),
  reconcileSerializedVehicles: () =>
    apiRequest<SerializedVehicleReconciliationReport>('/erp/inventory/vehicles/reconcile'),
};

export interface SerializedVehicleView {
  id: string;
  assetCode: string;
  vin: string;
  skuId?: string | null;
  skuCode?: string | null;
  vehicleModel: string;
  variantName: string;
  colorway: string;
  motorSerial: string;
  batterySerial: string;
  chargerSerial?: string | null;
  warehouseId?: string | null;
  warehouseCode?: string | null;
  warehouseName?: string | null;
  locationLabel?: string | null;
  custodianType: string;
  custodianId?: string | null;
  custodianName: string;
  ownershipType: string;
  ownerPartyName: string;
  qualityStatus: string;
  inventoryStatus: string;
  acquisitionRef?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedComponentHistoryView {
  id: string;
  vehicleUnitId: string;
  componentType: string;
  serialNumber: string;
  active: boolean;
  assignedAt: string;
  removedAt?: string | null;
  reason?: string | null;
}

export interface SerializedVehicleHistoryView {
  id: string;
  vehicleUnitId: string;
  eventType: string;
  fromWarehouseId?: string | null;
  toWarehouseId?: string | null;
  fromStatus?: string | null;
  toStatus?: string | null;
  fromQualityStatus?: string | null;
  toQualityStatus?: string | null;
  fromCustodian?: string | null;
  toCustodian?: string | null;
  referenceCode?: string | null;
  notes: string;
  createdAt: string;
}

export interface SerializedVehicleDetailView {
  unit: SerializedVehicleView;
  components: SerializedComponentHistoryView[];
  history: SerializedVehicleHistoryView[];
}

export interface SerializedVehicleReconciliationReport {
  balanced: boolean;
  summary: {
    totalUnits: number;
    availableUnits: number;
    qcHoldUnits: number;
    inTransitUnits: number;
    soldOrDeliveredUnits: number;
  };
  rows: Array<{
    warehouseCode: string;
    skuCode: string;
    balanceOnHandQty: number;
    serializedUnitCount: number;
    matched: boolean;
  }>;
  checks: Array<{ checkName: string; passed: boolean; details: string }>;
  discrepancies?: string[];
}

export interface PurchaseOrderLineView {
  id: string;
  poId: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  serialTracked: boolean;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  qcHoldQty: number;
  rejectedQty: number;
  invoicedQty: number;
  outstandingQty: number;
  replacementDueQty: number;
  unitCostPaise: number;
  taxRateBps: number;
}

export interface GrnLineView {
  id: string;
  grnId: string;
  poLineId: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  serialTracked: boolean;
  receivedQty: number;
  acceptedQty: number;
  qcHoldQty: number;
  explicitHoldQty: number;
  rejectedQty: number;
  invoicedQty: number;
  eligibleToInvoiceQty: number;
  unitCostPaise: number;
  taxRateBps: number;
}

export interface GrnQcInspectionView {
  id: string;
  grnId: string;
  grnLineId: string;
  vehicleUnitId?: string | null;
  vin?: string | null;
  skuId: string;
  skuCode: string;
  decision: string;
  defectCode?: string | null;
  remarks?: string | null;
  inspectedAt?: string | null;
}

export interface GrnView {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseCode: string;
  challanNumber: string;
  shipmentRef?: string | null;
  status: string;
  notes?: string | null;
  receivedAt: string;
  lines: GrnLineView[];
  inspections: GrnQcInspectionView[];
}

export interface SupplierInvoiceView {
  id: string;
  supplierId: string;
  supplierName: string;
  poId: string;
  poNumber: string;
  invoiceNumber: string;
  invoiceDate: string;
  subtotalPaise: number;
  taxPaise: number;
  freightPaise: number;
  discountPaise: number;
  totalPaise: number;
  matchStatus: string;
  varianceNotes?: string | null;
  journalEntryId?: string | null;
  createdAt: string;
}

export interface PurchaseOrderDetailView {
  order: PurchaseOrderView;
  lines: PurchaseOrderLineView[];
  grns: GrnView[];
  invoices: SupplierInvoiceView[];
}

export interface ProcurementReconciliationView {
  purchaseOrderCount: number;
  grnCount: number;
  pendingQcCount: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  totalAcceptedQty: number;
  totalQcHoldQty: number;
  totalRejectedQty: number;
  totalLegacyReceivedQty?: number;
  totalInvoicedQty: number;
  inventoryAssetDebitPaise: number;
  grniCreditPaise: number;
  grniDebitPaise: number;
  grniNetBalancePaise: number;
  apPostedCreditPaise: number;
  balanced: boolean;
  discrepancies: string[];
}
