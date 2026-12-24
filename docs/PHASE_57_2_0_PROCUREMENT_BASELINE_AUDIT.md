# HEROINE-EV — Phase 57.2.0 Procurement Baseline Audit

**Branch:** `feat/phase57-2-procurement-grn-qc`  
**Base `origin/main` SHA:** `8b81513e873217e273bfcc54de4af0f7c5c22df0`  
**Latest Applied Migration:** `V18` (`V1`–`V18` + `V17.1`)

---

## 1. Current-State Entity & Lifecycle Audit

```mermaid
erDiagram
    suppliers ||--o{ purchase_orders : supplies
    warehouses ||--o{ purchase_orders : receives_into
    purchase_orders ||--o{ purchase_order_items : contains
    sku_catalog ||--o{ purchase_order_items : references
    warehouses ||--o{ warehouse_stock_balances : tracks
    sku_catalog ||--o{ warehouse_stock_balances : tracks
    serialized_vehicles }o--|| sku_catalog : models
    serialized_vehicles }o--|| warehouses : located_at
    journal_entries ||--o{ journal_lines : balances
```

### Existing Reusable Modules
- **Procurement (`V14`):** `suppliers`, `purchase_orders`, `purchase_order_items`, `ProcurementSalesService`, `ProcurementSalesController`.
- **Warehouse & Serialized Inventory (`V14`, `V17`, `V17.1`, `V18`):** `WarehouseInventoryService`, `SerializedVehicleService`, `serialized_vehicles`, `serialized_vehicle_component_current`, `serialized_vehicle_components`, `serialized_vehicle_history`.
- **Accounting (`V14`):** `chart_of_accounts`, `journal_entries`, `journal_lines`, `AccountingService`.
- **Security & Demo Isolation (`V14`–`V16`):** `ErpSecurityService`, `DemoWorkspaceService`, `DemoIsolationFilter`, `PURCHASE_CREATE`, `PURCHASE_APPROVE`, `INVENTORY_READ`, `INVENTORY_WRITE`, `ACCOUNTING_READ`, `ACCOUNTING_JOURNAL_POST`.

## 2. Confirmed Defects & Gaps

1. **Full-PO Blind Receiving (`ProcurementSalesService.receivePurchaseOrder`):** Assumes full ordered quantity, bypasses GRN, serialized VIN capture, and incoming QC, and posts `DR 1200 / CR 2010` directly without GRNI.
2. **Missing Quantity Accounting:** `purchase_order_items` only has `quantity` and `received_qty` (missing `accepted_qty`, `qc_hold_qty`, `rejected_qty`, `invoiced_qty`).
3. **Missing GRN & Idempotency:** No `goods_receipt_notes` / `grn_lines` tables, no challan uniqueness, and no partial receipt locking.
4. **Missing Incoming QC Workflow:** No `grn_qc_inspections` checklist/decision tracking (`PASS`, `HOLD`, `FAIL`) linked to `SerializedVehicleService`.
5. **Missing Supplier Invoice & 3-Way Match:** No `supplier_invoices` / `supplier_invoice_lines` comparing `PO ↔ GRN ↔ Invoice`.
6. **Missing GRNI Account & Ledger Control:** No `2015 Goods Received Not Invoiced (GRNI)` account or GRNI clearing journal on matched invoice approval.

## 3. Target Implementation Plan (V19 + Services + UI)
- **Flyway `V19__phase57_2_procurement_grn_qc_invoice_matching.sql`:**
  - Seed COA `2015` (`Goods Received Not Invoiced (GRNI)`, `LIABILITY`, `CURRENT_LIABILITY`, `CREDIT`) and `1210` (`Inventory - Rejected / Quarantine` or use `1200` for accepted inventory only; rejected items excluded from accepted inventory valuation!).
  - Extend `purchase_orders` (`PARTIALLY_RECEIVED`, `CLOSED`) and `purchase_order_items` (`accepted_qty`, `qc_hold_qty`, `rejected_qty`, `invoiced_qty`, `CHECK (accepted_qty + qc_hold_qty + rejected_qty <= received_qty)`).
  - Add `goods_receipt_notes` (with `idempotency_key`, `challan_number` uniqueness per supplier, locking), `grn_lines`, `grn_qc_inspections`, `supplier_invoices` (unique `(supplier_id, invoice_number)`), `supplier_invoice_lines`, and `demo_workspace` equivalents for isolated demo operations.
  - Link `serialized_vehicles` optionally to `po_id`, `po_line_id`, `grn_id`, `grn_line_id`, `supplier_id` (nullable for legacy/non-PO units).
- **Backend Services:** `ProcurementGrnService` (PO locking, partial GRNs, idempotency, serialized VIN intake via `SerializedVehicleService`, QC PASS/HOLD/FAIL, inventory movement reconciliation, supplier invoice 3-way match, balanced GRNI/AP journals).
- **Frontend (`/admin/erp/procurement` + tabs/sections):** PO creation/approval, Partial GRN + VIN capture drawer, Incoming QC queue (`PASS`/`HOLD`/`FAIL`), Supplier Invoice 3-way matching, GRNI & Reconciliation dashboard.
