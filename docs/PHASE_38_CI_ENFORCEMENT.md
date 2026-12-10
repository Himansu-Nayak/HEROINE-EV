# PHASE 38 — CI/CD ENFORCEMENT & BRANCH PROTECTION PLAN

## 1. Local Workflow Added (`.github/workflows/heroine-ci.yml`)
- **Permissions:** Least-privilege `contents: read`.
- **SHA Pinning:** `actions/checkout@11d5960a326750d5838078e36cf38b85af677262`, `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020`, `actions/setup-java@cf277c60eb25467037889841efdb72551f06f6c3`.
- **Required Jobs:**
  1. `frontend-ci` (`npm ci`, `npm run typecheck`, `npm run lint`, `node --test tests/*.test.mjs`, `npm run build`, `node tests/e2e_routes.mjs`)
  2. `backend-ci` (Java 21 Temurin, `cd backend && mvn test -q`)
  3. `postgres-17-integration` (`postgres:17` service container with `pg_isready` healthcheck, applies all `V*.sql` migrations with `ON_ERROR_STOP=1`)
  4. `security-hygiene` (`npm audit --omit=dev --audit-level=high`, `git diff --check`)
  5. `ci-acceptance-gate` (`needs: [frontend-ci, backend-ci, postgres-17-integration, security-hygiene]`, `if: always()` — explicitly fails if any required job is `failure`, `cancelled`, or `skipped`).

## 2. Recommended Branch Protection (For Owner Configuration After Merge)
Require pull request reviews (`1+`) and mandatory status checks on `main`: `Frontend CI`, `Backend CI (Java 21)`, `PostgreSQL 17 Migration & Integration`, `Security & Supply-Chain Hygiene`, and `CI Acceptance Gate`.
