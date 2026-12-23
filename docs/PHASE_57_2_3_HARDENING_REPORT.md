# Phase 57.2.3 Hardening Report — Data Integrity, Safe Arithmetic & Cross-PO Locking

**PR:** `#13` (`feat/phase57-2-procurement-grn-qc`)  
**Base (`main`):** `8b81513e873217e273bfcc54de4af0f7c5c22df0`  
**Starting SHA:** `a4edfefcb9ae927306c504054dde281aeb68a620`  

## 1. Complete Canonical Request Fingerprints (`ProcurementGrnService`)
- `fingerprintGrn()` now hashes `poId`, normalized `challanNumber`, `shipmentRef`, `warehouseCode`, `notes`, sorted PO lines (`poLineId`, `receivedQty`), and sorted serialized unit metadata (`vin`, `motorSerial`, `batterySerial`, `chargerSerial`, `vehicleModel`, `variantName`, `colorway`, `locationLabel`).
- `fingerprintInvoice()` now hashes `poId`, normalized `invoiceNumber`, `invoiceDate`, `freightPaise`, `discountPaise`, sorted invoice lines, and resolved GRN allocations (`resolveLineAllocations`), fixing the empty `grnAllocations` + non-null `grnLineId` fallback bug.

## 2. Aggregate Invoice Allocation Validation & Deterministic Posting
- `registerSupplierInvoice()` rejects duplicate `poLineId`s, duplicate `grnLineId`s across the invoice, negative freight/discount, and non-positive quantities before acquiring row locks, then locks unique `po_line_id`s and `grn_line_id`s in ascending `UUID` order.
- `approveAndPostSupplierInvoice()` aggregates unique `po_line_id` and `grn_line_id` quantities, locks them in ascending `UUID` order before locking `supplier_invoices`, revalidates under locks, and applies each aggregate update once in a single transaction.

## 3. Safe `BigInteger` Tax & Money Arithmetic
- `registerSupplierInvoice()` computes `lineSub`, `lineTax = lineSub * taxRateBps / 10000`, `lineTotal`, `subtotal`, `tax`, and `total` using `BigInteger` with `longValueExact()` (`checkedPaise(...)`) and validates `0 <= taxRateBps <= 10000`, returning `400 BadRequestException` on overflow or negative total.

## 4. Source-Scoped GRNI Reconciliation
- `getReconciliation()` scopes `grniCredit` to `je.source_type = 'GRN_QC_PASS'` and `grniDebit` to `je.source_type = 'SUPPLIER_INVOICE_POSTED'`, checks `grniDebit == SUM(posted allocation subtotals)`, and preserves account `2015` non-negative control without letting unrelated `2015` postings contaminate procurement reconciliation.

## 5. Real `V19 -> V20` Legacy Migration & Cross-PO Stock Locking Tests
- `PostgresMigrationVerificationTest.phase5723RealV19ToV20LegacyMigrationOnPostgres17()` migrates a disposable PostgreSQL 17 schema to `V19`, inserts a historical `received_qty = 3` PO line, migrates to `V20`, and verifies `legacy_received_qty = 3` and `accepted_qty = 0`.
- `createGrn()` locks non-serialized `warehouse_stock_balances` rows in deterministic ascending `(warehouse_id, sku_id)` order (`lockAndEnsureStockBalanceRow`), verified by concurrent opposite-order cross-PO GRN execution on PostgreSQL 17.
