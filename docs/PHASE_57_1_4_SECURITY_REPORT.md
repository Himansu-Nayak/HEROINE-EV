# HEROINE-EV — Phase 57.1.4 Security Report

**Repository:** `Himansu-Nayak/HEROINE-EV`  
**PR / Branch:** `#11` (`feat/phase57-serialized-vehicle-inventory`)

- **Trigger DDL Separation (Least Privilege):** Application startup (`SerializedHistoryImmutabilityGuard`) no longer executes `DROP TRIGGER` or `CREATE TRIGGER` DDL; it performs a read-only `information_schema.triggers` check while Flyway (`V17_1__SerializedHistoryImmutabilityTriggers`) owns schema/trigger creation.
- **Append-Only Component & Vehicle Audit Logs:** PostgreSQL `BEFORE UPDATE OR DELETE` triggers block both `UPDATE` and `DELETE` on `serialized_vehicle_history`, `serialized_vehicle_components`, `demo_workspace.demo_serialized_vehicle_history`, and `demo_workspace.demo_serialized_vehicle_components`.
- **Single Active Component Constraint:** `PRIMARY KEY (vehicle_unit_id, component_type)` and `UNIQUE (component_type, serial_number)` on `serialized_vehicle_component_current` (and demo equivalent) prevent duplicate active components or cross-vehicle serial hijacking.
- **Ownership & Lifecycle Boundaries:** Generic status transitions freeze `ownershipType`, `ownerPartyName`, `custodianType`, and `custodianName`, and reject manual `SOLD`/`DELIVERED`/`IN_TRANSIT`/`DEALER_RECEIVED`/`CUSTOMER_OWNED`.
