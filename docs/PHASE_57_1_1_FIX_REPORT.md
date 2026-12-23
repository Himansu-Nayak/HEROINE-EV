# HEROINE-EV — Phase 57.1.1 Fix Report

**Branch:** `feat/phase57-serialized-vehicle-inventory` (PR #11)  
**Starting SHA:** `647a9bac5d10e633bbeba2c76e010f4d22f39410`  
**Production Flyway Baseline Confirmed:** `V16` (`V17` has never been applied to production)  
**Production Deployment Status:** `NOT DEPLOYED` (pending PR #11 review & owner migration approval)

---

## 1. Defects Identified & Root Causes

| Defect | Root Cause | Fix Applied |
|---|---|---|
| Registration defaulted to `PASSED` / `AVAILABLE` | `SerializedVehicleService.registerVehicle()` accepted browser-supplied `qualityStatus`/`inventoryStatus` and defaulted to `PASSED`/`AVAILABLE` | Enforced `qualityStatus = PENDING`, `inventoryStatus IN ('RECEIVED', 'QC_PENDING')` (default `QC_PENDING`), and `on_hand +1, qc_hold +1` |
| No `qc_hold_qty` in aggregate warehouse stock | `warehouse_stock_balances` only tracked `on_hand`, `reserved`, `damaged`, allowing `QC_PENDING`/`QC_HOLD` units to appear available | Added `qc_hold_qty INT NOT NULL DEFAULT 0 CHECK (qc_hold_qty >= 0)` to `warehouse_stock_balances` & `demo_workspace.demo_stock_balances` + `delta_qc_hold` in movements |
| Incomplete reconciliation | `reconcile()` skipped unlinked SKUs, inactive warehouses, and `qc_hold`/`reserved`/`damaged` bucket parity | Rebuilt `reconcile()` to verify unlinked SKUs, active warehouses, duplicate VIN/motor/battery/charger, state consistency, and bidirectional bucket parity |
| Custodian validation gap | `registerVehicle` / `transferVehicle` allowed `DEALER`/`DISTRIBUTOR` while storing warehouse UUIDs | Restricted Phase 57.1 registration & internal warehouse transfers strictly to `WAREHOUSE` custody |
| In-memory pagination | `listVehicles()` loaded all rows and called `subList` | Replaced with SQL `COUNT(*)` + `LIMIT ? OFFSET ?` |
| Missing DB unique charger serial & cascade history risk | `charger_serial` had no unique constraint; history FKs used `ON DELETE CASCADE` | Added `UNIQUE (charger_serial)` and `ON DELETE RESTRICT` on `serialized_vehicle_components` & `serialized_vehicle_history` |

---

## 2. Transition-to-Stock-Effect Table

| Transition | `on_hand` | `qc_hold` | `reserved` | `damaged` | `available` (`on_hand - reserved - damaged - qc_hold`) |
|---|---|---|---|---|---|
| Register (`QC_PENDING` / `RECEIVED`) | `+1` | `+1` | `0` | `0` | `0` |
| QC Release (`QC_PENDING`/`QC_HOLD` → `AVAILABLE`) | `0` | `-1` | `0` | `0` | `+1` |
| QC Hold (`AVAILABLE` → `QC_HOLD`) | `0` | `+1` | `0` | `0` | `-1` |
| QC Fail (`PENDING`/`HOLD`/`AVAILABLE` → `DAMAGED`) | `0` | `-1` (if QC) | `0` | `+1` | `-1` (if AVAILABLE) |
| Warehouse Transfer (`AVAILABLE` + `PASSED` only) | `-1` src / `+1` dst | `0` | `0` | `0` | `-1` src / `+1` dst |
| Reserve / Allocate (`AVAILABLE` → `RESERVED`/`ALLOCATED`) | `0` | `0` | `+1` | `0` | `-1` |
| Sell (`RESERVED`/`ALLOCATED` → `SOLD`) | `-1` | `0` | `-1` | `0` | `0` |
| Return (`SOLD`/`DELIVERED` → `RETURNED`) | `+1` | `+1` | `0` | `0` | `0` |
| Retire (`RETIRED`) | `-1` | `-1` (if QC) | `-1` (if res) | `-1` (if dmg) | `-1` (if AVAILABLE) |
