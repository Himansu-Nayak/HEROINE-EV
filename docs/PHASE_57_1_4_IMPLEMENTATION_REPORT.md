# HEROINE-EV — Phase 57.1.4 Implementation Report

**Repository:** `Himansu-Nayak/HEROINE-EV`  
**PR / Branch:** `#11` (`feat/phase57-serialized-vehicle-inventory`)  
**Starting SHA:** `05c037eaa3e5881555ccda504ec74195489808da`  
**Production Flyway Baseline:** `V16` (`V17`, `V17.1`, `V18` remain unapplied in production)

---

## 1. Component Event & Authoritative Current-State Separation (`V18`)

- Added forward migration `V18__phase57_1_4_component_events_and_current_state.sql` creating `serialized_vehicle_component_current` and `demo_workspace.demo_serialized_vehicle_component_current` with `PRIMARY KEY (vehicle_unit_id, component_type)` and `UNIQUE (component_type, serial_number)`.
- Added `event_type VARCHAR(24)` (`INSTALLED` / `REMOVED`) to `serialized_vehicle_components` and `demo_serialized_vehicle_components`.
- `swapComponent()` now:
  1. Rejects no-op replacement (`newSerialNumber == currentSerial`) with `400 Bad Request`.
  2. Rejects serials currently assigned to another vehicle (`409 Conflict`).
  3. Inserts a `REMOVED` event preserving the actual prior `assigned_at` timestamp and `removed_at = now` into the append-only component event table.
  4. Inserts an `INSTALLED` event with `assigned_at = now` into the append-only component event table.
  5. Updates `serialized_vehicle_component_current` and `serialized_vehicles` atomically, supporting full `A -> B -> C -> A` cycles without any `UPDATE` or `DELETE` on `serialized_vehicle_components`.

## 2. Reserved / Allocated QC `FAIL` & State-Machine Normalization

- `applyQualityAction()` now rejects `FAIL` on `RESERVED` and `ALLOCATED` units with `400 Bad Request` (`"Cannot fail QC on RESERVED/ALLOCATED unit; release reservation to AVAILABLE first"`), preventing unexplained `ConflictException` stock errors.
- `transitionStatus()` normalizes `quality_status` on every transition (`DAMAGED -> FAILED`, `QC_HOLD -> HOLD`, `RETURNED/QC_PENDING -> PENDING`, `AVAILABLE -> PASSED`).
- `reconcile()` counts `qcHoldUnits` strictly from `inventory_status IN ('RECEIVED', 'QC_PENDING', 'QC_HOLD', 'RETURNED')` (never `OR quality_status = 'HOLD'`), and validates active warehouse, active `VEHICLE` `serial_tracked` SKU, `serialized_vehicle_component_current` consistency, and bidirectional stock ledger balance.

## 3. Flyway Trigger Ownership & Read-Only Runtime Guard

- Flyway `V17_1__SerializedHistoryImmutabilityTriggers` owns PostgreSQL `BEFORE UPDATE OR DELETE` trigger installation.
- `SerializedHistoryImmutabilityGuard` is now a **read-only** `@PostConstruct` verification check against `information_schema.triggers`, requiring no DDL permissions at runtime.
