# HEROINE-EV — Phase 57.2 Accounting & GRNI Report

**Branch:** `feat/phase57-2-procurement-grn-qc`

## Ledger Policy & Controls
1. **PO Creation / Approval:** No financial journal posted.
2. **Physical GRN (`QC_PENDING` / `HOLD` / `FAIL`):** No `1200 Inventory Asset` or `2015 GRNI` posting for unaccepted, held, or rejected units.
3. **QC `PASS` (`GRN_QC_PASS`):**
   - `DR 1200 Inventory Asset` = accepted net subtotal (`qty * unit_cost_paise`, excluding recoverable GST)
   - `CR 2015 Goods Received Not Invoiced (GRNI)` = accepted net subtotal
4. **3-Way Matched Supplier Invoice Approval (`SUPPLIER_INVOICE_POSTED`):**
   - Blocked if `match_status` is `QUANTITY_VARIANCE`, `PRICE_VARIANCE`, `TAX_VARIANCE`, or `BLOCKED`.
   - Nonzero `freight_paise` or `discount_paise` sets `match_status = 'BLOCKED'` and is rejected from posting until an accountant-approved landed-cost/discount allocation policy is implemented.
   - When `MATCHED` (`freight == 0 && discount == 0`):
     - `DR 2015 Goods Received Not Invoiced (GRNI)` = `subtotal_paise`
     - `DR 2200 GST Tax Control Payable` = `tax_paise` (recoverable GST input tax, matching `ProcurementSalesService`)
     - `CR 2010 Accounts Payable` = `total_paise`
- **Supplier Invoice Allocation Reservation Model (Unreserved Proposed Model):** `registerSupplierInvoice()` records proposed allocations in `supplier_invoice_grn_allocations` without locking out other draft invoices; `approveAndPostSupplierInvoice()` revalidates all allocations under canonical `FOR UPDATE` locks (`ConflictException` if another posted invoice consumed those units).
- **Supplier Invoice Cancellation:** Not supported in Phase 57.2 (`POSTED` invoices/journals are immutable; cancellation/credit-note reversal is deferred to finance reversal phase).
- **Supplier AP Settlement & Returns Scope:**
   - `supplier_invoices` is separate from legacy `erp_invoices` and is not marked `PAID` by `erp_invoices` payment methods; dedicated supplier AP settlement, supplier returns, debit/credit notes, and `replacement_due_qty` execution are deferred to the next finance/returns phase.
6. **Reconciliation (`GET /api/v1/erp/procurement/reconciliation`):** Verifies `accepted + hold + rejected + legacy_received == received`, `1200 GRN_QC_PASS debit == 2015 GRNI credit`, `2015 GRNI net >= 0`, `2015 GRNI debit + 2200 GST input == 2010 AP credit`, and `SerializedVehicleService.reconcile(false).balanced()`.

## Decisions Flagged for Accountant / Owner Sign-Off
- Strict zero price/tax variance tolerance and zero freight/discount blocking are currently enforced; any tolerance or landed-cost/discount allocation policy requires accountant/owner approval.
