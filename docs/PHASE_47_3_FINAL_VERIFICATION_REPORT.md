# HEROINE-EV — Phase 47.3 Final Verification Report

**Date:** 2026-12-18

**Repository:** `C:\Users\himan\OneDrive\Desktop\Heroine-Ev`

**Branch:** `feat/phase47-controlled-baseline-recovery`

**HEAD:** `06c45a1e311e342ade3a6b3744984ca7a80723d1`

**Final classification:** **BLOCKED — TEST DATABASE ISOLATION INCIDENT REQUIRES OWNER REVIEW**

## Scope and safety

Phase 47.3 performed isolated verification and one narrowly scoped Windows test-harness correction. No product feature, application runtime code, database migration, business price, production configuration, or external service was intentionally modified. No branch switch, merge, commit, push, or deployment occurred. The original active branch remains protected at its Phase 47.2 reference.

## Verification results

| Gate | Result | Evidence |
|---|---|---|
| PostgreSQL encoding | **CONDITIONALLY VERIFIED** | Isolated PostgreSQL 17.8 database: UTF8 server/client, `C` collation/ctype. Production encoding/collation is not documented, so parity is blocked. |
| Populated V9→V13 upgrade | **VERIFIED** | 13 Flyway versions validated/applied; V9 synthetic users/customers/reservations and Unicode values preserved; replay did not rerun migrations. |
| Migration failure/retry | **VERIFIED** | Intentional V10 relation conflict rolled back to V9; after removing only test conflict, V10–V13 retry succeeded. |
| Backend H2 suite | **VERIFIED** | `mvn -o -B -f backend/pom.xml test` in disposable copy: 36 tests, 0 failures/errors/skips. |
| Backend PostgreSQL suite | **VERIFIED** | Maven test suite against isolated PostgreSQL 17.8 UTF8 DB: 36 tests, 0 failures/errors/skips; Flyway validated 13 migrations. |
| PostgreSQL customer repository Unicode read | **VERIFIED** | Targeted Spring/JPA test: 1 test passed against the populated upgraded V13 DB. |
| Phase 26 PostgreSQL reliability test | **VERIFIED IN ISOLATION** | Explicitly rerun against fresh PostgreSQL 17.8 UTF8 test DB: 1/1 passed, covering concurrent reservations, OTP replay, idempotency, and outbox locking. |
| Payment webhook duplicate concurrency | **VERIFIED** | 16 simultaneous valid duplicate deliveries: one event insert and 15 duplicate acknowledgements. Invalid signature returned 401 and persisted no event. |
| Payment settlement/refund | **NOT IMPLEMENTED / BLOCKED** | Webhook only records events; the synthetic payment/order did not change. Gateway initiation remains fail-closed pending sandbox adapter activation. No real/sandbox payment was made. |
| TypeScript | **VERIFIED** | `npm run typecheck` exited 0 in disposable source copy. |
| ESLint | **VERIFIED WITH WARNING** | `npm run lint` exited 0; one unused-variable warning in generated `backend/target/site/jacoco/.../prettify.js`. |
| Frontend tests | **VERIFIED IN ISOLATION** | 65 database-independent Node tests passed; the PostgreSQL integration test passed separately against the isolated test DB. The initial aggregate run is not accepted as isolated (see incident below). |
| Production build | **VERIFIED** | `npm run build`: compilation succeeded; 82 static pages generated. |
| Route/API smoke | **VERIFIED AFTER FIX** | `node tests/e2e_routes.mjs`: 53 routes plus validation/offline API assertions passed; exit code 0 after the cleanup fix. |
| Git whitespace | **VERIFIED** | `git diff --check` passed after the test-harness correction; final check is recorded with this report. |

Backend/frontend checks ran from disposable source copies except the one tracked change to `tests/e2e_routes.mjs`. The initial aggregate Node test run did not use a disposable database; the isolation incident below limits the overall result. No build outputs were added to the repository.

### Commands and execution notes

Executed in the task-specific disposable source copy:

```text
npm run typecheck
npm run lint
node --test <all tests/*.test.mjs except phase26_postgres_integration.test.mjs>
DB_HOST=127.0.0.1, DB_PORT=55432, DB_NAME=heroine_phase473_node_test: node --test tests/phase26_postgres_integration.test.mjs
npm run build
node tests/e2e_routes.mjs
mvn -o -B -f backend/pom.xml test
mvn -o -B -f backend/pom.xml '-Dspring.datasource.url=jdbc:postgresql://127.0.0.1:55432/heroine_phase473_backend_test' '-Dspring.datasource.username=[isolated test role omitted]' '-Dspring.datasource.password=[omitted]' '-Dspring.datasource.driver-class-name=org.postgresql.Driver' test
mvn -o -B -f backend/pom.xml org.flywaydb:flyway-maven-plugin:10.20.1:migrate '-Dflyway.url=jdbc:postgresql://127.0.0.1:55432/heroine_phase473_node_test' '-Dflyway.locations=filesystem:backend/src/main/resources/db/migration'
```

The final H2 and PostgreSQL runs each executed 36 tests with zero failures, errors, or skips. An initial H2 run included a temporary PostgreSQL-only Unicode repository test fixture and errored because that fixture was absent from H2; it was removed from the disposable copy and the canonical 36-test H2 suite passed on rerun. The targeted repository test separately passed on populated PostgreSQL V13. The webhook concurrency fixture was synthetic; its initial test-only order reference exceeded a schema limit and was shortened before the successful run. The initial aggregate frontend run also included the PostgreSQL test with its default endpoint; it was rerun as 65 database-independent tests plus one PostgreSQL test with explicit isolated connection settings.

## Database isolation incident — owner review required

The initial `node --test` run discovered `tests/phase26_postgres_integration.test.mjs:52-54`. The file defaults to `127.0.0.1:5432` and database `HEROINE-EV_TEST` when database environment variables are absent; all six relevant variables were absent for that run. Its `cleanupPgTestData()` at `:66-74` deletes all rows at setup and teardown in: `otp_verification_grants`, `api_idempotency_records`, `api_reservation_holds`, `api_test_ride_bookings`, `api_service_tickets`, `workflow_audit_history`, `notification_outbox`, and `email_idempotency_records`.

The initial 66/66 aggregate result is **not accepted as isolated evidence**. It may have cleared pre-existing records from a local database on port 5432. I did not inspect that database after discovering the fallback and cannot establish whether it held pre-existing test data or whether localhost was forwarded. There is no evidence that production was targeted, but I cannot certify that no pre-existing local database was affected. No further connection to port 5432 was made. The test subsequently passed 1/1 against a fresh isolated UTF8 test database on port 55432, while the other 65 tests passed with the integration test excluded.

**Required owner action:** Review the local PostgreSQL/test-data impact and confirm the fallback target was disposable before considering the phase fully verified. Do not attempt restoration without the database owner’s direction and a verified backup.

## Pricing protection

No pricing file or migration was changed. The existing values remain inconsistent: backend V3 seed `₹1,14,900` (`backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql:55` and `src/lib/pricing/authoritative-catalog.ts:18`) versus frontend `₹1,19,900` (`src/data/vehicles.ts:116`, product copy `src/app/(consumer)/vehicles/veloce-urban/page.tsx:62`, and the frontend catalog at `src/lib/pricing/authoritative-catalog.ts:24`). The commercial decision remains **NEEDS OWNER APPROVAL**; neither value is designated approved.

## Remaining risks and dependencies

1. **Production DB parity:** Obtain authoritative production encoding, client encoding, collation, and locale configuration; repeat the isolated verification with matching settings if they differ.
2. **Payments:** Do not activate collection. A verified provider sandbox adapter and transactional settlement/refund processing, including payment/order state transition tests, are still required.
3. **Commercial approval:** Owner must confirm Veloce Urban base price before any price reconciliation.
4. **Operational confidence:** This local test does not establish production deployment, backup/restore, provider, monitoring, infrastructure, or real-customer readiness.
5. **Test isolation incident:** Owner review is required for the earlier localhost `HEROINE-EV_TEST` run and its table-wide test cleanup.

## Final Git state

- Branch and HEAD unchanged: `feat/phase47-controlled-baseline-recovery` / `06c45a1e311e342ade3a6b3744984ca7a80723d1`.
- Original active branch was not checked out or modified.
- Tracked change: `tests/e2e_routes.mjs` only (Windows smoke-test process cleanup).
- Phase 47.1/47.2 untracked reports were preserved.
- Five Phase 47.3 reports were added.
- No commit or push was made.

**Overall:** **BLOCKED** pending owner review of the possible local test-database cleanup, confirmation of production encoding parity, and future payment-settlement work. No production deployment is authorized by this report.
