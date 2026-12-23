# HEROINE-EV — Phase 57.2 Implementation Report

**Branch:** `feat/phase57-2-procurement-grn-qc` (from `origin/main` `8b81513e873217e273bfcc54de4af0f7c5c22df0`)

## Implemented Subphases
- **57.2.1 PO Quantity Ledger (`V19` + `V20` + `ProcurementGrnService`):** Tracks `ordered`, `received`, `accepted`, `qc_hold`, `rejected`, `legacy_received`, `invoiced`, `outstanding`, and `replacement_due_qty` with DB check constraints.
- **57.2.2 Partial GRN Engine (`goods_receipt_notes`, `grn_lines`):** Supports multiple partial deliveries, `FOR UPDATE` PO/line locking, atomic `ON CONFLICT (idempotency_key) DO NOTHING` + SHA-256 `request_fingerprint` deduplication, and `(supplier_id, challan_number)` uniqueness.
- **57.2.3 Serialized Vehicle Intake:** Integrates directly with `SerializedVehicleService.registerVehicle()` for `serial_tracked` VEHICLE SKUs, linking `po_id`, `po_line_id`, `grn_id`, `grn_line_id`, and `supplier_id`.
- **57.2.4 Incoming QC (`grn_qc_inspections`):** Quantity-aware `PASS`/`HOLD`/`FAIL` (`passQty`, `holdQty`, `failQty`) for non-serialized GRN lines and unit-level `PASS`/`HOLD`/`FAIL` for serialized vehicles.
- **57.2.5 Warehouse & Inventory Integration:** Accepted units enter `AVAILABLE`; held units remain in `qc_hold_qty`; failed units move to `damaged_qty` (excluded from available stock and GRNI).
- **57.2.6 Supplier Invoice & Receipt-Specific 3-Way Match (`supplier_invoice_grn_allocations`):** Enforces explicit one-to-many GRN line allocations (`grnAllocations`), preventing cross-PO/cross-line/HOLD/FAIL/over-invoiced allocations.
- **57.2.7 GRNI & Accounting Integration:** Seeds `2015 GRNI`; `PASS` posts `DR 1200 / CR 2015` (net of recoverable GST); matched invoice `approveAndPostSupplierInvoice` posts `DR 2015 (subtotal) + DR 2200 (GST input) / CR 2010 (AP)`; nonzero freight/discount is `BLOCKED` pending accountant policy.
- **57.2.8 Frontend (`/admin/erp/procurement`):** Full integrated UI for Suppliers, POs, Partial GRN + VIN entry, Incoming QC queue, GRN-line-allocated 3-Way Supplier Invoices, and GRNI reconciliation.
- **57.2.9 Demo Isolation (P0):** `DemoIsolationFilter` + `ProcurementGrnController` fail closed with `403` for demo principals.
