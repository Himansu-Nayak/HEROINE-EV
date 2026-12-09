# HEROINE-EV — Phase 36: PostgreSQL 17 Verification

- **PR #1 Remediation Branch Migrations (`V1`–`V9`):** Applied from scratch via `psql.exe -v ON_ERROR_STOP=1` against temporary isolated PostgreSQL 17 database `heroine_p36_pg_test` (`0` errors, database dropped after verification).
- **Important Compatibility Note:** PR #1 (`feat/heroine-pr1-security-functional-remediation`) contains Flyway migrations `V1`–`V9` only. Phase 15–26 migrations (`V10`–`V13`) reside separately on the stacked `feat/heroine-transaction-integrity-reliability` (PR #2) and `feat/heroine-phase34-recovery` branches.
