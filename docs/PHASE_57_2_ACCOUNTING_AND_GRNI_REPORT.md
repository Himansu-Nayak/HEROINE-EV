# HEROINE-EV — Phase 57.2 Accounting & GRNI Report

**Branch:** `feat/phase57-2-procurement-grn-qc`

## Ledger Policy & Controls
1. **PO Creation / Approval:** No financial journal posted.
2. **Physical GRN (`QC_PENDING` / `HOLD` / `FAIL`):** No `1200 Inventory Asset` or `2015 GRNI` posting for unaccepted, held, or rejected units.
3. **QC `PASS` (`GRN_QC_PASS`):**
   - `DR 1200 Inventory Asset` = accepted line value (`qty * unit_cost_paise + tax`)
   - `CR 2015 Goods Received Not Invoiced (GRNI)` = accepted line value
4. **3-Way Matched Supplier Invoice Approval (`SUPPLIER_INVOICE_POSTED`):**
   - Blocked if `match_status` is `QUANTITY_VARIANCE`, `PRICE_VARIANCE`, `TAX_VARIANCE`, or `BLOCKED`.
   - When `MATCHED`:
     - `DR 2015 Goods Received Not Invoiced (GRNI)` = `total_paise`
     - `CR 2010 Accounts Payable` = `total_paise`
5. **Reconciliation (`GET /api/v1/erp/procurement/reconciliation`):** Verifies `accepted + hold + rejected == received`, `1200 GRN_QC_PASS debit == 2015 GRNI credit`, `2015 GRNI debit == 2010 AP credit`, and `SerializedVehicleService.reconcile(false).balanced()`.

## Decisions Flagged for Accountant / Owner Sign-Off
- Tax/freight variance tolerance is currently **strict zero tolerance** (`unit_cost_paise` and `tax_rate_bps` must match PO exactly). Any tolerance policy should be owner-approved before enabling auto-approval.
