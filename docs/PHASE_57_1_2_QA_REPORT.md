# HEROINE-EV — Phase 57.1.2 QA Report

**Branch:** `feat/phase57-serialized-vehicle-inventory` (PR #11)

- **H2 / MockMvc Suite (`SerializedVehicleAcceptanceTest.java`)**: Verifies all lifecycle edges (`RESERVED`, `ALLOCATED`, `AVAILABLE`, `DELIVERED -> RETURNED -> QC RELEASE`, `DEMO`), rejection of manual `SOLD`/`DELIVERED`/`IN_TRANSIT`/`CUSTOMER_OWNED` and ownership mutation, bucket-aware warehouse transfers, `DAMAGED -> HOLD` bucket transfer, `reconcile(true)` returning `balanced == true`, concurrent duplicate VIN rejection, and `ON DELETE RESTRICT`.
- **Disposable PostgreSQL 17 (`PostgresMigrationVerificationTest.java`)**: Verifies `V1`–`V17.1`, concurrent duplicate VIN uniqueness, bucket-aware transfers, `DAMAGED -> HOLD` bucket transfer, `SOLD`/`DELIVERED` and ownership mutation rejections, `reconcile(false)` and `reconcile(true)` (`balanced == true`), and negative `DELETE`/`UPDATE` tests on all 4 history/component tables against Flyway-installed PostgreSQL triggers.
- **Automated CI Playwright E2E (`playwright-serialized-e2e` job in `.github/workflows/heroine-ci.yml`)**: Boots disposable PostgreSQL 17 + Spring Boot + Next.js production start, registers an ephemeral `INVENTORY_MANAGER` user, and runs `tests/phase57_1_serialized_vehicles_e2e.mjs` end-to-end across desktop, tablet, and mobile viewports (never skipping authenticated tests).
- **Production Migration Status**: `V17` is **not** deployed to production (`heroine_ev_db` remains on `V16` pending owner PR #11 review and merge).
