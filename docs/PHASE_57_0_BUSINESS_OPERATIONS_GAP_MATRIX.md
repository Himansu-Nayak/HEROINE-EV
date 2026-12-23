# HEROINE-EV — Phase 57.0 Business Operations Gap Matrix

**Audit Date:** 2026-12-23  
**Baseline SHA:** `65568fbe490040461741ab4199eebac53da250ea`

| Capability | Frontend Route | Backend Endpoint(s) | Database Table(s) | Classification | Phase 57.1 Action |
|---|---|---|---|---|---|
| Multi-warehouse SKU quantities & movements | `/admin/erp/inventory` | `/api/v1/erp/inventory/{warehouses,skus,balances,movements,transfers,reconcile}` | `warehouses`, `sku_catalog`, `warehouse_stock_balances`, `warehouse_stock_movements` | `VERIFIED` | Preserve & integrate reconciliation |
| Dealer aggregate colorway stock | `/admin/inventory` | `/api/v1/admin/inventory/**` | `vehicle_inventory`, `inventory_movements` | `VERIFIED` | Preserve |
| Individual vehicle unit registry (VIN/Asset ID) | `/admin/erp/inventory/vehicles` (Missing) | `/api/v1/erp/inventory/vehicles/**` (Missing) | `serialized_vehicles` (Missing) | `MISSING` | **Implement in V17 + Service + API + UI** |
| Component serial tracking (Motor, Battery, Charger) & swap history | Missing | Missing | `serialized_vehicle_components` (Missing) | `MISSING` | **Implement in V17 with non-destructive history** |
| Vehicle lifecycle state machine (`RECEIVED` → `QC_PENDING` → `AVAILABLE` / `QC_HOLD` → `IN_TRANSIT` / `SOLD` / etc.) | Missing | Missing | `serialized_vehicles` + `serialized_vehicle_history` (Missing) | `MISSING` | **Implement validated backend transitions & immutable history** |
| Separate Physical Custody vs Commercial Ownership | Missing | Missing | `serialized_vehicles` (`custodian_type/id`, `ownership_type/party`) | `MISSING` | **Implement explicit custody & ownership fields** |
| Serialized unit vs aggregate warehouse balance reconciliation | Missing | `/api/v1/erp/inventory/vehicles/reconcile` (Missing) | `serialized_vehicles` vs `warehouse_stock_balances` | `MISSING` | **Implement automated reconciliation endpoint & UI** |
| Isolated Demo Workspace for Serialized Vehicles | `/admin/erp/inventory/vehicles` | `/api/v1/erp/inventory/vehicles/**` | `demo_workspace.demo_serialized_vehicles`, `demo_serialized_vehicle_history`, `demo_serialized_vehicle_components` (Missing) | `MISSING` | **Implement in V17 + `DemoWorkspaceService`** |
| Real Customer 6-digit OTP Email Inbox Delivery | `/account/login` | `/api/v1/auth/otp/{request,verify}` | `verification_tokens`, `notification_events` | `PRODUCTION_UNVERIFIED` | Requires owner external mailbox test |
