# HEROINE-EV — Phase 30: PostgreSQL 17 CI Report

- **Service Container:** `postgres:17` with ephemeral `HEROINE-EV_TEST` database, temporary `postgres`/`postgres` credentials, and `--health-cmd="pg_isready -U postgres -d HEROINE-EV_TEST"`.
- **Execution Gate:** `if: needs.repo-capabilities.outputs.has_pg_integration == 'true'` ensures `postgres:17` only runs when `tests/phase26_postgres_integration.test.mjs` and `backend/src/main/resources/db/migration` exist.
- **Migration & Test Sequence:** Applies `V*.sql` (`V1`–`V13`) in version order via `psql -v ON_ERROR_STOP=1`, then runs `node --test tests/phase26_postgres_integration.test.mjs` against real PostgreSQL 17 (never H2).
