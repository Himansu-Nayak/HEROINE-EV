# HEROINE-EV — Phase 30: Branch Protection Plan

- **Current State:** `main` has no branch protection (`404 Branch not protected`) and no rulesets (`[]`). Nothing was modified in Phase 30.
- **Recommended Rules for `main` (After Bootstrap PR Merge):**
  1. Require pull request reviews before merging (at least 1 approval).
  2. Require status checks to pass before merging:
     - `Frontend CI (Typecheck, Lint, Unit, Build, E2E)`
     - `Security & Supply-Chain Hygiene`
     - `Backend CI (Java 21, Maven, Flyway)` *(once `backend/` lands on `main` via PR #2)*
     - `PostgreSQL 17 Migration & Integration CI` *(once `V1`–`V13` & PG tests land on `main` via PR #2)*
  3. Block force-pushes and branch deletions.
