# Phase 47.3.1 — Test Isolation Root Cause

## Connection selection

The integration test `tests/phase26_postgres_integration.test.mjs` sets a host, port, database name, and other connection defaults when its process variables are empty (`:52-60`). For the initial aggregate run, the recorded environment check found `DATABASE_URL`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, and `DB_PASSWORD` absent. The test therefore populated its fallback and selected `127.0.0.1:5432` / `HEROINE-EV_TEST`.

The fallback is not guarded by a server identity check, database ownership marker, unique run identifier, or proof that the database was created by this test. The `_TEST` suffix is only a name; it does not isolate a database.

`src/lib/email/pg-pool.ts:35-43` treats a non-empty URL or required `DB_*` fields as sufficient PostgreSQL configuration. `:60-86` creates a `pg.Pool` from the selected settings. There is no test-mode rule that rejects the default PostgreSQL port or an existing database. `pgQuery` delegates to `Pool.query` (`:93-99`).

## Destructive cleanup path

`cleanupPgTestData()` in `tests/phase26_postgres_integration.test.mjs:66-75` runs eight unconditional, sequential `DELETE FROM <table>` statements. There is no `WHERE` clause, test-run marker, row-count assertion, or explicit transaction around the sequence.

The routine runs at the beginning of the test (`:83-85`). It runs again in an `after` hook (`:77-81`), but cleanup errors are caught and ignored. Pool closure is also caught. The test's successful result therefore supports completion of the initial cleanup but cannot prove that final cleanup completed. A failure in a later cleanup statement would not roll back earlier successful deletes.

The direct `pgPool.pgQuery` calls use `Pool.query`, not the `withPgTransaction` helper. PostgreSQL's normal autocommit behavior applies to each successful statement individually. No enclosing test transaction or aggregate rollback is established.

## Test execution and evidence gap

The `node --test` command discovered the real-PostgreSQL integration test in the aggregate suite. The retained Phase 47.3 summary recorded 66/66 passing. A later correctly isolated rerun split that into 65 database-independent tests and one PostgreSQL integration test on a newly created test cluster. That verifies code behavior on the new cluster only.

The original raw Node output and disposable source copy were removed before the fallback was recognized. The surviving Phase 47.3 report contains the aggregate result but no original connection log, `DELETE` row counts, or per-statement results. No database or log inspection in this phase can recover table contents that were not recorded.

## Connection lifetime

The test's TypeScript compilation child is launched synchronously with `execFileSync` before the test starts; it is not a persistent worker. The reservation/outbox operations are awaited by the test. The `after` hook attempts `closePgPool()`, and the Node test process exited. Even if hook-level pool closure failed, process termination closes that process's sockets. No retained connection or background process from the test is established by available evidence.

## Root cause summary

1. The integration test silently converts missing configuration into a live localhost connection.
2. It assumes a database named with a test suffix is disposable without establishing ownership.
3. Setup and teardown use table-wide deletes rather than rows owned by a unique test run.
4. Cleanup is not transactional, and teardown failures are suppressed.
5. The test does not record affected-row counts or verify the target database identity before destructive operations.

No isolation fix is implemented in Phase 47.3.1. Proposed controls are documented separately.
