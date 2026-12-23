# HEROINE-EV — Phase 57.1.3 Implementation, QA & Security Report

**Repository:** `Himansu-Nayak/HEROINE-EV`  
**PR / Branch:** `#11` (`feat/phase57-serialized-vehicle-inventory`)  
**Starting SHA:** `44ec1f0dc309a69ff8680a22b297d73552908c52`  
**Production Flyway Baseline:** `V16` (read-only verified via `psql` on `heroine_ev_db`; `V17`/`V17.1` remain unapplied in production)

---

## 1. Remediations Implemented

1. **Bucket-Aware Warehouse Transfers (`SerializedVehicleService.transferVehicle()`)**
   - `AVAILABLE` -> `on_hand` (`1, 0, 0, 0, 0`)
   - `RESERVED` / `ALLOCATED` -> `on_hand + reserved` (`1, 1, 0, 0, 0`)
   - `RECEIVED` / `QC_PENDING` / `QC_HOLD` / `RETURNED` -> `on_hand + qc_hold` (`1, 0, 0, 1, 0`)
   - `DAMAGED` / `SERVICE_HOLD` -> `on_hand + damaged` (`1, 0, 1, 0, 0`)
   - `DEMO` -> `on_hand + demo` (`1, 0, 0, 0, 1`)
   - `SOLD` / `DELIVERED` / `RETIRED` -> rejected (`400 Bad Request`) and transfer form disabled in UI (`src/app/(admin)/admin/erp/inventory/vehicles/page.tsx`).
2. **QC HOLD from Damaged States (`SerializedVehicleService.applyQualityAction()`)**
   - `DAMAGED` / `SERVICE_HOLD` -> `HOLD` decrements `damaged_qty` by `1` and increments `qc_hold_qty` by `1` cleanly.
   - `RELEASE` requires a QC-bucket status and rejects `FAILED` quality status (`400 Bad Request`).
3. **Ownership Freeze in Generic Transitions (`SerializedVehicleService.transitionStatus()`)**
   - Rejects any non-blank `ownershipType`, `ownerPartyName`, `custodianType`, or `custodianName` in `TransitionStatusRequest` (`400 Bad Request`).
   - Does not modify `ownership_type` or `owner_party_name` in `UPDATE serialized_vehicles`.
4. **Disabled Manual `SOLD` / `DELIVERED` Transitions**
   - Removed `SOLD` from `ALLOCATED` and `DELIVERED` from `SOLD` in `ALLOWED_TRANSITIONS`; `transitionStatus()` explicitly rejects `SOLD`, `DELIVERED`, `IN_TRANSIT`, `DEALER_RECEIVED`, and `CUSTOMER_OWNED` until sales-order and delivery workflows exist.
5. **Genuinely Append-Only Component History (`V17_1__SerializedHistoryImmutabilityTriggers`, `SerializedHistoryImmutabilityGuard`, `SerializedVehicleService.swapComponent()`)**
   - `swapComponent()` inserts an append-only `active = FALSE, removed_at = now` record for the replaced serial and a new `active = TRUE` record for the replacement serial; zero `UPDATE` or `DELETE` statements on `serialized_vehicle_components` or `demo_workspace.demo_serialized_vehicle_components`.
   - Flyway Java migration `V17_1__SerializedHistoryImmutabilityTriggers` (H2-compatible, PostgreSQL-enforced) and `SerializedHistoryImmutabilityGuard` install `BEFORE UPDATE OR DELETE` triggers blocking **both `UPDATE` and `DELETE`** on all four history/component tables.

---

## 2. Verification Separation

- **H2 / MockMvc (`SerializedVehicleAcceptanceTest.java`)**: Executed in GitHub Actions `Backend CI (Java 21)`.
- **PostgreSQL 17 (`PostgresMigrationVerificationTest.java`)**: Executed in GitHub Actions `PostgreSQL 17 Migration & Integration` against disposable PostgreSQL 17, including negative `UPDATE` and `DELETE` trigger assertions on all 4 tables and concurrent duplicate VIN registration.
- **Authenticated Playwright (`tests/phase57_1_serialized_vehicles_e2e.mjs`)**: Executed in GitHub Actions `playwright-serialized-e2e` against disposable PostgreSQL 17 + Spring Boot + Next.js (`next start`), covering login, registration, QC hold/release, QC fail + release rejection, warehouse transfers, battery swap history, reconciliation, and desktop/tablet/mobile viewports.
- **Production Deployment / Migration**: Not executed (`heroine_ev_db` remains on `V16`; PR #11 remains open for owner merge review).
