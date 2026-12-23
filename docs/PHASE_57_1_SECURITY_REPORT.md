# HEROINE-EV — Phase 57.1 Security Report

**Branch:** `feat/phase57-serialized-vehicle-inventory`

---

## 1. Access Control & RBAC

- Read & Reconciliation (`GET /api/v1/erp/inventory/vehicles/**`): requires `OWNER`, `ADMIN`, `INVENTORY_MANAGER`, `DISTRIBUTOR`, or `INVENTORY_READ`.
- Mutations (`POST` register, assign-warehouse, transfer, quality, status, components/swap): requires `OWNER`, `ADMIN`, or `INVENTORY_MANAGER` **and** `INVENTORY_WRITE`.
- Unauthenticated requests return `401 Unauthorized`; `CUSTOMER` requests return `403 Forbidden`.

## 2. Demo Workspace Isolation

- `DemoIsolationFilter` permits `/api/v1/erp/**` only because every endpoint in `SerializedVehicleController` evaluates `demoWorkspaceService.isDemo(auth)` and routes `demo = true` exclusively to `demo_workspace.demo_serialized_vehicles`, `demo_serialized_vehicle_components`, `demo_serialized_vehicle_history`, `demo_warehouses`, `demo_skus`, `demo_stock_balances`, `demo_stock_movements`, and `demo_audit_logs`.
- `SerializedVehicleAcceptanceTest` verifies a `demo.inv` session querying for production `VIN-571-OD-0001` receives `totalItems: 0` with `DEMO DATA — NOT ACTUAL COMPANY FINANCIALS`.
