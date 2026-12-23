# HEROINE-EV — Phase 57.1 Implementation Report

**Branch:** `feat/phase57-serialized-vehicle-inventory`  
**Base `main` SHA:** `65568fbe490040461741ab4199eebac53da250ea`  
**Production Deployment Status:** `NOT DEPLOYED` (pending PR review, CI, and explicit owner migration approval for `V17`)

---

## 1. Migration Introduced (`V17__phase57_1_serialized_vehicle_inventory.sql`)

Preserves `V1`–`V16` untouched and adds:
- `serialized_vehicles` (asset code, unique VIN, optional `sku_id`, model/variant/color, unique `motor_serial`/`battery_serial`/`charger_serial`, `warehouse_id`, `location_label`, `custodian_type/id/name`, `ownership_type/owner_party_name`, `quality_status`, `inventory_status`, `acquisition_ref`, `version`).
- `serialized_vehicle_components` (non-destructive component assignment history for `MOTOR`, `BATTERY`, `CHARGER`).
- `serialized_vehicle_history` (immutable movement, QC, status, and component swap audit trail).
- `demo_workspace.demo_serialized_vehicles`, `demo_workspace.demo_serialized_vehicle_components`, `demo_workspace.demo_serialized_vehicle_history` (seeded with `DEMO-AST-001` & `DEMO-AST-002`).

---

## 2. Backend & Frontend Artifacts

- **Backend (`com.heroine.ev.erp`):**
  - `SerializedVehicleDtos.java`
  - `SerializedVehicleService.java` (state-machine validation, `SELECT ... FOR UPDATE` locking, aggregate stock sync, component swap history, reconciliation)
  - `SerializedVehicleController.java` (`/api/v1/erp/inventory/vehicles/**`: list/search, detail, register, assign-warehouse, transfer, quality, status, components/swap, reconcile)
- **Frontend:**
  - `src/lib/api/endpoints/erp.ts` (typed client methods & views)
  - `src/components/admin/AdminShell.tsx` & `src/app/(admin)/admin/erp/inventory/page.tsx` (navigation links)
  - `src/app/(admin)/admin/erp/inventory/vehicles/page.tsx` (overview cards, registration form, VIN/serial search, filters, detail drawer with transfer, QC hold/release, component swap, and immutable timeline)
