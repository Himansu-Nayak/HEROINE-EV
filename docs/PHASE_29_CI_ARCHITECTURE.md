# HEROINE-EV — Phase 29: CI Architecture

- **Workflow File:** `.github/workflows/heroine-ci.yml`
- **Triggers:** `push` (`main`, `feat/**`, `chore/ci-bootstrap*`), `pull_request` (`main`, `feat/**`).
- **Permissions:** Top-level `contents: read` (least privilege; no write, deploy, or secret-publishing permissions).
- **Concurrency:** `group: ${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: true`.
- **Jobs:**
  1. `frontend-ci` (Node 22, `npm ci`, `typecheck`, `lint`, unit tests, `next build`, `e2e_routes.mjs`)
  2. `backend-ci` (Temurin Java 21, Maven `mvn test -B`, Flyway validation)
  3. `postgres-17-integration` (`postgres:17` service container, `pg_isready` health check, `V1`–`V13` migration chain, `phase26_postgres_integration.test.mjs`)
  4. `security-hygiene` (`npm audit --omit=dev --audit-level=high`, `npm audit --audit-level=high`, tracked secret-file scan)
