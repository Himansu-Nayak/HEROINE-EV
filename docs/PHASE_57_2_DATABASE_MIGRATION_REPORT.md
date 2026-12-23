# HEROINE-EV — Phase 57.2 Database Migration Report

**Migration:** `backend/src/main/resources/db/migration/V19__phase57_2_procurement_grn_qc_invoice_matching.sql`

- **Historical Migrations:** `V1`–`V18` and `V17.1` are untouched.
- **COA Addition:** `2015` (`Goods Received Not Invoiced (GRNI)`).
- **Schema Extensions:**
  - `purchase_orders`: extended `chk_po_status` with `PARTIALLY_RECEIVED`, `CLOSED`.
  - `purchase_order_items`: added `accepted_qty`, `qc_hold_qty`, `rejected_qty`, `invoiced_qty`, `replacement_due_qty` with `chk_poi_qty` invariant constraint.
  - `serialized_vehicles`: added nullable `po_id`, `po_line_id`, `grn_id`, `grn_line_id`, `supplier_id` + indexes.
- **New Tables:** `goods_receipt_notes`, `grn_lines`, `grn_qc_inspections`, `supplier_invoices`, `supplier_invoice_lines` with FKs, `UNIQUE` idempotency/document constraints, and `CHECK` invariants.
- **Production Status:** Not applied to `heroine_ev_db` (awaiting owner PR review, merge, and `allow_pending_migrations=19` approval).
