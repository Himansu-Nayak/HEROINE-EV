# HEROINE-EV — Phase 57.0 Current State Audit

**Audit Date:** 2026-12-23  
**Base `origin/main` SHA:** `65568fbe490040461741ab4199eebac53da250ea`  
**Feature Branch:** `feat/phase57-serialized-vehicle-inventory`  
**Live Production Release (`/api/release`):** `20261223T042435Z-65568fbe4900` (`heroine-ev-backend` & `heroine-ev-frontend` active)

---

## 1. Existing Architecture & Preserved Foundations

| Layer | Component / Migration | Current Capability | Status |
|---|---|---|---|
| **Migrations V1–V13** | Core platform, RBAC, Vehicles, Dealers, CRM, Test Rides, Reservations, Outbox | Applied on production & verified in PostgreSQL 17 CI | `VERIFIED` |
| **Migration V14** | `chart_of_accounts`, `journal_entries`, `warehouses`, `sku_catalog`, `warehouse_stock_balances`, `warehouse_stock_movements`, `suppliers`, `purchase_orders`, `distributors`, `erp_invoices` | Double-entry accounting, multi-warehouse SKU quantity ledger (`SELECT ... FOR UPDATE`), procurement, invoicing, and distributor territory | `VERIFIED` |
| **Migration V15** | `users.is_demo`, `user_invitations`, `INVITED` status | Single-use invitation tokens, one-time `OWNER` bootstrap, `AdminController` / `AdminUserManagementService` | `VERIFIED` |
| **Migration V16** | `demo_workspace.*` schema + `DemoIsolationFilter` | Fail-closed centralized demo boundary & persistent isolated demo sandbox | `VERIFIED` |
| **Aggregate Dealer Stock** | `VehicleInventory` (`vehicle_inventory` + `inventory_movements`) | Tracks aggregate available/reserved quantities per `(dealer_id, vehicle_id, colorway_slug)` | `VERIFIED` |
| **Aggregate Warehouse Stock** | `WarehouseInventoryService` (`/api/v1/erp/inventory/**`) | Tracks aggregate SKU quantities (`on_hand_qty`, `reserved_qty`, `damaged_qty`) & paired transfers per `(warehouse_id, sku_id)` | `VERIFIED` |

---

## 2. Serialized Vehicle Inventory Gap (Phase 57.1 Scope)

- `sku_catalog` already has a `serial_tracked BOOLEAN` column (`V14`), and `/admin/erp/inventory` sets `serialTracked: skuCategory === 'VEHICLE'` on SKU creation, **but no database table, domain service, API endpoints, or UI existed to register, locate, inspect, transfer, QC-hold/release, or reconcile individual physical vehicle units by VIN, motor serial, battery serial, and charger serial.**
- Receiving 5 scooters previously only incremented `warehouse_stock_balances.on_hand_qty` by 5 without creating 5 traceable asset records or component assignment history.
- Physical custody (`warehouses` / partner custodian) and legal/commercial ownership (`COMPANY_OWNED`, `DISTRIBUTOR_HELD`, `DEALER_HELD`, `CONSIGNMENT`, `CUSTOMER_OWNED`) were not modeled per unit.
