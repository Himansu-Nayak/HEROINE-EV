# Phase 57.2.2 Hardening Report — Concurrency, Lock Ordering, Idempotency & Reconciliation

**PR:** `#13` (`feat/phase57-2-procurement-grn-qc`)  
**Base (`main`):** `8b81513e873217e273bfcc54de4af0f7c5c22df0`  
**Previous Verified CI Run:** `51358492714` on `e5e7b586abdff19335f5d52b0a5aa436ded696fa` (6/6 jobs passed)  
**Scope:** Concurrency & PostgreSQL row-lock ordering, explicit invoice allocation semantics, conflict-safe idempotency, reconciliation invariants, legacy migration verification, demo isolation, and UI error/status clarity.

## 1. Canonical PostgreSQL Lock Ordering (`ProcurementGrnService`)
All transactional entry points (`createGrn`, `inspectGrnItem`, `registerSupplierInvoice`, `approveAndPostSupplierInvoice`) follow one strict top-down hierarchy and acquire multi-row `SELECT ... FOR UPDATE` locks in deterministic ascending `UUID` order:
1. `purchase_orders` (parent PO header)
2. `purchase_order_items` (UUID-sorted)
3. `goods_receipt_notes` (GRN header)
4. `grn_lines` (UUID-sorted)
5. `grn_qc_inspections` (QC inspection rows, when applicable)
6. `supplier_invoices` (invoice header, during posting)

All quantities are re-read and re-validated after acquiring row locks, preventing lock-order inversion deadlocks and lost updates.

## 2. Explicit Invoice Allocation Reservation Semantics
- **Chosen Model:** **Unreserved Proposed Allocation Model** (explicitly documented and surfaced in UI & API).
- **Rationale:** Pre-post supplier invoice cancellation/voiding is deferred to the finance/returns phase; reserving accepted GRN quantities on unposted draft registrations without a cancellation workflow could strand stock.
- **Behavior:**
  - `registerSupplierInvoice()` validates against current `accepted_qty - invoiced_qty` and records proposed allocations in `supplier_invoice_grn_allocations` without mutating `grn_lines.invoiced_qty` or `purchase_order_items.invoiced_qty`.
  - `approveAndPostSupplierInvoice()` acquires canonical row locks, re-validates every GRN allocation against `accepted_qty - invoiced_qty`, throws `ConflictException` (HTTP `409`) if another posted invoice consumed the quantity, and atomically updates `grn_lines.invoiced_qty`, `purchase_order_items.invoiced_qty`, `supplier_invoices.match_status = 'POSTED'`, and posts the `2015 GRNI` -> `2010 AP` journal.
  - UI (`/admin/erp/procurement`) explicitly labels `MATCHED` invoices as `MATCHED · PROPOSED (UNRESERVED)` and `POSTED` invoices as `POSTED (CONFIRMED)`, and surfaces `Legacy Received` separately.

## 3. Idempotency & Reconciliation Invariants
- `createGrn()` and `registerSupplierInvoice()` use `ON CONFLICT (idempotency_key) DO NOTHING` / `SELECT ... FOR UPDATE` lookup to return the existing record on identical retries, and reject reusing a `challan_number` or `invoice_number` with a different `idempotency_key` (`ConflictException`).
- `getReconciliation()` verifies:
  - GRN line balance: `received_qty == accepted_qty + qc_hold_qty + rejected_qty`
  - PO line balance: `received_qty - legacy_received_qty == SUM(grn_lines.received_qty)` and `accepted_qty == SUM(grn_lines.accepted_qty)`
  - GRN vs posted invoice allocations: `grn_lines.invoiced_qty == SUM(POSTED allocations)`
  - Invoice line vs allocation totals: `supplier_invoice_lines.invoiced_qty == SUM(allocations)`
  - Accounting invariants: `1200 Inventory == 2015 GRNI` (procurement), `2015 GRNI net >= 0`, `2015 GRNI + 2200 Variance == 2010 AP`
  - Serialized vehicle reconciliation (`serializedVehicleService.reconcile(false).balanced()`)

## 4. UI Error Handling & Legacy Separation
- `src/app/(admin)/admin/erp/procurement/page.tsx` uses `Promise.allSettled` for secondary reads (`listGrns`, `listSupplierInvoices`, `getProcurementReconciliation`) and surfaces explicit error/unavailable banners rather than silently converting failures into empty lists or zero metrics.
- `Approve PO` and `Approve & Clear GRNI` wrap API calls in `try/catch` and display errors in `[role="alert"]`.

## 5. Deferred Scope (Not Implemented in Phase 57.2)
- Supplier debit/credit notes, return-to-vendor (RTV) after acceptance, pre-post supplier invoice cancellation/voiding, and automated AP bank settlement remain deferred to the finance/returns phase.
- Production deployment (`heroineev.com`) and Flyway `V19`/`V20` application on `heroine_ev_db` are **NOT PERFORMED** pending PR #13 review and merge.
