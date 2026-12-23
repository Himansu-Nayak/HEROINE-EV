# HEROINE-EV — Phase 57.1.1 QA Report

**Branch:** `feat/phase57-serialized-vehicle-inventory` (PR #11)

## 1. Automated Test Coverage

- **H2 / MockMvc 20-Scenario Acceptance (`SerializedVehicleAcceptanceTest.java`):**
  - Enforces `QC_PENDING` / `PENDING` on registration, rejects `AVAILABLE`/`DEALER` bypass, validates `qc_hold_qty` on registration, hold, release, and fail, rejects duplicate VIN/motor/battery/charger (`409`), verifies 2-thread concurrent duplicate VIN registration (1 success, 1 `ConflictException`), verifies `RESERVED → ALLOCATED → SOLD → DELIVERED` & invalid jump rejection, verifies `ON DELETE RESTRICT` blocks deleting units with history, verifies SQL `LIMIT/OFFSET` pagination, bidirectional reconciliation, and `demo_workspace` isolation.
- **Real PostgreSQL 17 Acceptance (`PostgresMigrationVerificationTest.java`, `@Tag("disposable-postgres")`):**
  - Verifies Flyway `V1`–`V17`, 2-thread concurrent duplicate VIN constraint on PostgreSQL 17, QC release, warehouse transfer, bidirectional reconciliation (`balanced = true`), and `demo_workspace` isolation.
- **Playwright Functional Verification (`tests/phase57_1_serialized_vehicles_e2e.mjs` + `tests/phase53_playwright_acceptance.mjs`):**
  - Verifies `/admin/erp/inventory/vehicles` at desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) with zero horizontal overflow and zero uncaught browser errors, plus authenticated registration, QC release, and battery swap flow.

## 2. Release Gate Verdict

**VERIFIED — READY FOR OWNER MERGE REVIEW** *(pending CI completion on the latest PR #11 commit; production deployment remains unexecuted pending owner approval).*
