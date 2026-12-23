# HEROINE-EV — Phase 57.2 QA Report

**Branch:** `feat/phase57-2-procurement-grn-qc`

## Verification Matrix
- **H2 / MockMvc (`ProcurementGrnAcceptanceTest.java`):** Verified supplier registration, PO creation, RBAC rejection, legacy blind `/receive` disabled (`400`), partial GRN with VIN capture, idempotency retry, `PASS`/`FAIL` QC, missing GRN allocation rejection (`400`), over-invoice `QUANTITY_VARIANCE` blocking, nonzero freight `BLOCKED`, matched invoice posting (`2015 + 2200 -> 2010`), duplicate post rejection (`409`), demo isolation `403` across `FINANCE_ACCOUNTANT`/`ADMIN`/`INVENTORY_MANAGER`, and `getReconciliation().balanced() == true`.
- **PostgreSQL 17 (`PostgresMigrationVerificationTest.java`):** Verified `V1`–`V20` (21 migrations), the full **20-unit end-to-end scenario**, **Phase 57.2.1 hardening tests**, and **Phase 57.2.2 concurrency & lock-ordering tests** (concurrent QC release vs invoice registration, concurrent identical supplier invoice idempotency returning same ID & single allocation set, opposite-order GRN allocations `[A,B]` vs `[B,A]`, and reconciliation invariants across `grn_lines`, `purchase_order_items`, and `supplier_invoice_grn_allocations`).
- **Playwright E2E (`tests/phase57_2_procurement_grn_e2e.mjs`):** Verified authenticated browser flow on `/admin/erp/procurement` across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) viewports with zero uncaught page errors or horizontal overflow.
- **Production Deployment:** Not performed.
