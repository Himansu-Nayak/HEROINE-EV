# HEROINE-EV — Phase 57.2 Database Migration Report

**Migrations:** `V19__phase57_2_procurement_grn_qc_invoice_matching.sql` and `V20__phase57_2_1_grn_allocations_idempotency_and_legacy.sql`

- **Historical Migrations:** `V1`–`V18` and `V17.1` are untouched.
- **Production Legacy PO Count (read-only verified on `200.97.161.128`):** `0` purchase orders and `0` legacy received PO lines in `heroine_ev_db`.
- **COA Addition:** `2015` (`Goods Received Not Invoiced (GRNI)`).
- **Schema Extensions (`V19` + `V20`):**
  - `purchase_orders`: extended `chk_po_status` with `PARTIALLY_RECEIVED`, `CLOSED`.
  - `purchase_order_items`: added `accepted_qty`, `qc_hold_qty`, `rejected_qty`, `invoiced_qty`, `replacement_due_qty`, and `legacy_received_qty` with `chk_poi_qty` invariant constraint; historical `received_qty > 0` rows are preserved as `legacy_received_qty` without fabricating `accepted_qty`.
  - `serialized_vehicles`: added nullable `po_id`, `po_line_id`, `grn_id`, `grn_line_id`, `supplier_id` + indexes.
  - `grn_lines`: added `invoiced_qty` and `explicit_hold_qty` with nonnegative/upper-bound checks.
  - `goods_receipt_notes` & `supplier_invoices`: added `request_fingerprint` for conflict-safe idempotency.
- **New Tables:** `goods_receipt_notes`, `grn_lines`, `grn_qc_inspections`, `supplier_invoices`, `supplier_invoice_lines`, `supplier_invoice_grn_allocations` with FKs, `UNIQUE` idempotency/document constraints, and `CHECK` invariants.
- **Production Status:** Not applied to `heroine_ev_db` (awaiting owner PR review, merge, and `allow_pending_migrations=19,20` approval).
