# HEROINE-EV — Phase 29: PostgreSQL 17 CI

- **Service Container:** `postgres:17` with ephemeral `POSTGRES_DB: HEROINE-EV_TEST`, temporary `postgres`/`postgres` credentials, and `--health-cmd="pg_isready -U postgres -d HEROINE-EV_TEST"`.
- **Migration Verification:** Applies all `backend/src/main/resources/db/migration/V*.sql` (`V1`–`V13`) in version order via `psql -v ON_ERROR_STOP=1`.
- **Integration Tests:** Runs `node --test tests/phase26_postgres_integration.test.mjs` with an ephemeral test `OTP_HASH_SECRET`. No production data or credentials are used.
