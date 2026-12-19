# Phase 47.1 — PostgreSQL Verification Plan

## Status

H2 tests are verified for the active backend; PostgreSQL is **BLOCKED locally / NOT VERIFIED**. `docker info` could not connect to the Docker engine. `psql` and `pg_isready` are not installed. Do not use project `.env` or an unknown/default database. No DB connection was attempted.

## Current schema/runtime evidence

- Backend uses Flyway (`spring.flyway.enabled`, migration location `classpath:db/migration`) and Hibernate `ddl-auto: validate`; this is not Liquibase.
- `backend/pom.xml` declares PostgreSQL driver with runtime scope but does not pin a version in the dependency declaration; Spring Boot parent 3.4.3 manages it. The resolved version was not printed or separately verified in this phase.
- The backend test profile uses H2 in PostgreSQL compatibility mode (`jdbc:h2:mem:heroine_test;MODE=PostgreSQL...`). The previous Maven evidence is 36/36 tests on H2. This does not prove PostgreSQL syntax, constraints, row locks, isolation, or concurrency.
- V1–V9 use PostgreSQL types such as UUID and `TIMESTAMP WITH TIME ZONE`; entity IDs/times and Hibernate schema validation should be checked against the exact database version.
- RC V10–V13 add `ON CONFLICT`, `FOR UPDATE`, `FOR UPDATE SKIP LOCKED`, unique constraints, checks and PG-native behaviors. `tests/phase26_postgres_integration.test.mjs` exercises OTP replay, concurrent reservation uniqueness, outbox worker claiming and idempotent replay. The script directly issues `DELETE` against tables and has fallback DB names/credentials in its source; this is test code, not safe to run until isolated `DATABASE_URL`/connection settings are positively pinned and the target database identity is asserted. No values from environment were read.
- `application-postgres-test.yml` points to environment-selected PostgreSQL host/db and defaults to database name `HEROINE-EV`; that default is not safe evidence of isolation and must not be used as-is.
- No Hibernate dialect override was found in the inspected application profile; Hibernate chooses based on JDBC metadata. Exact dialect/version behavior remains to be verified.

## Verification matrix

| Test | H2 | PostgreSQL |
|---|---|---|
| Existing backend suite | 36/36 passed, 0 failed/skipped, temporary copied backend, H2 `test` profile | Pending; Docker engine unavailable and no local client/server verified |
| V10–V13 migrations | Not in active branch H2 run; H2 migration profile only has selected branch tree | Pending; V10–V13 exist in local RC tree only |
| Unique constraints | H2 behavior exercised where current tests cover it; not equivalent to PG proof | Pending |
| Transaction behavior | Current Spring tests, H2 only | Pending |
| Booking concurrency | No current active-branch PG test | RC PG test includes concurrent reservation case; not run now |
| Payment concurrency | No active payment system; RC has payment schema/guards, no verified payment concurrency test result here | Pending and gateway owner approval required |
| Repository queries | H2 integration tests passed | Pending |

## Safe isolated procedure (not executed)

1. Use a CI job or disposable PostgreSQL 17 instance created solely for this run, with a unique database and ephemeral credentials. Confirm the server/container ID and database name are test-only before the first write.
2. Set explicit connection properties for that process only. Do not source repository `.env`; do not use `HEROINE-EV`, production, staging, or a shared developer database.
3. Run migrations against an empty database and record `flyway_schema_history`; expected version sequence for RC is V1–V13 without gaps/duplicates. Apply no migration to a pre-existing DB.
4. Run schema validation and targeted PG tests (idempotency, reservation conflict, payment/webhook idempotency where implemented, outbox locking, rollback). Use a dedicated ephemeral schema/database and assert its identity in test setup.
5. Capture PG server version, driver resolved version, commands, exit status and counts. Drop only the disposable resource created for that run.

This procedure requires an available authorized isolated PG environment. No software was installed and no system service/configuration changed.
