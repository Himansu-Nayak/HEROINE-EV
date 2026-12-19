# HEROINE-EV — Phase 47.3.1 Database Isolation Incident Report

**Incident:** Phase 47.3 aggregate Node test used a PostgreSQL fallback connection
**Repository branch:** `feat/phase47-controlled-baseline-recovery`
**HEAD:** `06c45a1e311e342ade3a6b3744984ca7a80723d1`
**Impact classification:** **POSSIBLE IMPACT — INSUFFICIENT EVIDENCE**
**Phase status:** **BLOCKED**

## Executive finding

The initial `node --test` run reached the PostgreSQL integration test's fallback target at `127.0.0.1:5432`, database `HEROINE-EV_TEST`. The test executes eight table-wide `DELETE` statements before its integration work and attempts the same cleanup after the test. The test had no row-count capture and no run-scoped predicates.

The prior aggregate result reported 66 tests passed. Since the integration test calls the cleanup routine before executing assertions, that pass is evidence that the initial cleanup statements completed without throwing. Each cleanup statement is issued separately through `pg.Pool.query`; the cleanup routine has no encompassing transaction. Therefore, if rows existed, those deletes committed independently. Whether any pre-existing rows were present is unknown.

The after-hook repeats cleanup but suppresses cleanup errors. The aggregate pass does not prove that final cleanup completed. The test may have left test-created rows if that hook failed partway through.

No database connection was opened during this investigation. No SQL was run against `HEROINE-EV_TEST`, no restore or repair was attempted, and no PostgreSQL service was changed.

## Evidence and limits

- `tests/phase26_postgres_integration.test.mjs:52-60` installs defaults when the corresponding process variables are absent. The recorded environment check showed `DATABASE_URL` and all `DB_*` variables absent for the initial aggregate run. No database credential values are reproduced in this report.
- `src/lib/email/pg-pool.ts:60-86` prefers `DATABASE_URL`; otherwise it constructs a pool from the `DB_*` variables. It does not verify that the server or database was created for the current test run.
- `tests/phase26_postgres_integration.test.mjs:66-85` shows the unscoped setup cleanup and then the integration test. The eight exact table names and per-table evidence are in [the evidence and impact matrix](PHASE_47_3_1_EVIDENCE_AND_IMPACT_MATRIX.md).
- The final Phase 47.3 report records the initial aggregate result and the later isolated rerun: 65 database-independent tests plus one PostgreSQL integration test against a fresh isolated database. That later pass does not establish the original database's contents or undo earlier operations.
- Existing PostgreSQL incident-date log files were reviewed using read-only, shared-file access. The standard PostgreSQL 17 log for 2026-12-18 was 979 bytes; the corresponding PostgreSQL 18 log was empty. Neither contained a line naming `HEROINE-EV_TEST`. This is not proof that no connection or statement occurred: logging may omit database names or statements, use another destination, or have rotated.
- The separate Phase 47.3 isolated-cluster log contained no `HEROINE-EV_TEST` match and is not evidence about the port 5432 instance.
- The available PowerShell history had no matching Phase 47.3/test command entries. The original raw Node test output and temporary source copy had been removed during the previous phase's cleanup before the isolation issue was recognized. The prior Phase 47.3 report is the remaining summary record.
- PostgreSQL 17 and 18 Windows services were observed running, but available evidence does not establish which process served port 5432 at the incident time or whether localhost was forwarded.

## What can and cannot be concluded

**Established:** The test source selected the local fallback target. The initial test completed successfully according to the retained aggregate report. Its setup cleanup therefore likely completed all eight calls. The operations had no table-wide transaction or rollback mechanism.

**Unknown:** Whether any of the eight tables contained rows before the test; how many rows any delete affected; whether the connection reached a local service or a forwarded endpoint; whether the after-hook completed every delete; and whether test-created rows remain.

The evidence does not support either “no impact” or “confirmed existing data loss.” The incident remains **POSSIBLE IMPACT — INSUFFICIENT EVIDENCE** and the baseline remains **BLOCKED** pending owner review.

## Required handling

Follow the owner-led process in [the decision register](PHASE_47_3_1_OWNER_DECISION_REQUIRED.md). Do not restore or reconcile data without the database owner's direction and a verified backup. Do not use the isolated rerun as evidence about the affected database.
