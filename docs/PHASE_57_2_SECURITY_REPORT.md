# HEROINE-EV — Phase 57.2 Security Report

**Branch:** `feat/phase57-2-procurement-grn-qc`

- **RBAC Enforcement (`ProcurementGrnController`):**
  - `POST /purchase-orders/{poId}/grns` & `POST /grns/{grnId}/qc`: `OWNER`, `ADMIN`, or `INVENTORY_MANAGER` with `INVENTORY_WRITE`.
  - `POST /supplier-invoices`: `OWNER`, `ADMIN`, or `FINANCE_ACCOUNTANT` with `PURCHASE_APPROVE` or `ACCOUNTING_JOURNAL_CREATE`.
  - `POST /supplier-invoices/{invoiceId}/approve-post`: `OWNER`, `ADMIN`, or `FINANCE_ACCOUNTANT` with `PURCHASE_APPROVE`.
- **Concurrency & Idempotency:** `FOR UPDATE` row locking on `purchase_orders`, `purchase_order_items`, `goods_receipt_notes`, `grn_lines`, `grn_qc_inspections`, and `supplier_invoices`; unique `idempotency_key` constraints on GRNs and Supplier Invoices; unique `(supplier_id, challan_number)` and `(supplier_id, invoice_number)`.
- **Audit Trail:** `GRN_CREATED`, `GRN_QC_PASS`, `GRN_QC_HOLD`, `GRN_QC_FAIL`, `SUPPLIER_INVOICE_REGISTERED`, `SUPPLIER_INVOICE_POSTED`.
- **Canonical Lock Hierarchy (Phase 57.2.2):** All GRN, QC, invoice registration, and invoice posting transactions acquire `FOR UPDATE` locks in a single deterministic order (`purchase_orders -> purchase_order_items (UUID-sorted) -> goods_receipt_notes -> grn_lines (UUID-sorted) -> grn_qc_inspections -> supplier_invoices`), eliminating cross-transaction lock-inversion deadlocks.
- **Demo Isolation (P0 Fixed):** `DemoIsolationFilter` explicitly denies `/api/v1/erp/procurement/` (`403 DEMO_ISOLATION_VIOLATION`) and `ProcurementGrnController` rejects `demoWorkspaceService.isDemo(auth)` with `AccessDeniedException` (`403`), verified for `FINANCE_ACCOUNTANT`, `ADMIN`, and `INVENTORY_MANAGER` demo principals.
- **Atomic Idempotency:** `createGrn()` and `registerSupplierInvoice()` use `INSERT ... ON CONFLICT (idempotency_key) DO NOTHING` paired with canonical SHA-256 `request_fingerprint` verification, preventing PostgreSQL aborted-transaction failures and rejecting key reuse with different payloads (`409 Conflict`).
