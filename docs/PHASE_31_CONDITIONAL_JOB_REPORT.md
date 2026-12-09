# HEROINE-EV — Phase 31: Conditional Job Verification

- **`repo-capabilities` Job:** Evaluates `[ -f backend/pom.xml ]` (`has_backend`) and `[ -f tests/phase26_postgres_integration.test.mjs ] && [ -d backend/src/main/resources/db/migration ]` (`has_pg_integration`).
- **On `origin/main` & PR #1 (`feat/heroineev-premium-experience`):**
  - `frontend-ci`: **RUNS** (verified `0` exit in clean worktree).
  - `security-hygiene`: **RUNS** (flags inherited `zod 3.25.76` on `main`, passes on PR #1 `zod 4.6.7`).
  - `backend-ci`: **SKIPPED** (explicitly skipped by `if: needs.repo-capabilities.outputs.has_backend == 'true'`, never marked passed).
  - `postgres-17-integration`: **SKIPPED** (explicitly skipped, never marked passed).
- **On PR #2 (`feat/heroine-transaction-integrity-reliability`):**
  - All 4 jobs (`frontend-ci`, `backend-ci`, `postgres-17-integration`, `security-hygiene`) **RUN** and pass.
