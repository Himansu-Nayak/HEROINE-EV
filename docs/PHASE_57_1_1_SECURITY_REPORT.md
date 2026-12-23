# HEROINE-EV — Phase 57.1.1 Security Report

**Branch:** `feat/phase57-serialized-vehicle-inventory` (PR #11)

- **Authorization**: Unauthenticated requests to `/api/v1/erp/inventory/vehicles/**` return `401 Unauthorized`; `CUSTOMER` requests return `403 Forbidden`; mutations require `OWNER`/`ADMIN`/`INVENTORY_MANAGER` + `INVENTORY_WRITE`.
- **Custody Integrity**: `registerVehicle` and `transferVehicle` strictly reject non-`WAREHOUSE` custodian types (`DEALER`, `DISTRIBUTOR`, `CUSTOMER`, `SERVICE_CENTER`) until partner handover is implemented in a subsequent phase.
- **History Immutability**: `serialized_vehicle_components` and `serialized_vehicle_history` use `ON DELETE RESTRICT` foreign keys and have no delete endpoints.
- **Demo Isolation**: `demo.inventory` requests route exclusively to `demo_workspace.demo_serialized_*` and `demo_workspace.demo_stock_balances`, returning `totalItems: 0` when querying production VINs.
