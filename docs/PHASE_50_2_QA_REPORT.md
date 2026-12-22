# Phase 50.2 — QA Report

**Date:** 20–21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline HEAD:** `f0575e4062eaf38aa7da0cae94f85418b93bf801`
**Classification:** **COMPLETE** — all locally executable CI-equivalent checks passed and the actual GitHub-hosted workflow run `50664637050` passed all mandatory jobs and the acceptance gate. Branch protection was documented only and remains unapplied pending separate owner approval.

## Local verification environment

- OS: Windows (PowerShell), Git Bash available for shell syntax checks
- Node.js for CI-equivalent frontend execution: `v22.24.0` (via npm's `node@22` package; repository `.nvmrc` / `engines.node` specify 22)
- npm CLI: `11.12.1`
- Java: `21.0.11` (Oracle JDK on PATH; CI uses Temurin 21 via pinned `setup-java`)
- Maven: `3.9.11`
- PostgreSQL: `17.8` server binaries at `C:\Program Files\PostgreSQL\17\bin`
- GitHub CLI: `2.106.0` (read-only repository API queries only)
- Local verification logs: `ci-reports/` (gitignored generated output, not committed)

## Executed checks and real results

| Check | Command / method | Exit | Result |
| --- | --- | ---: | --- |
| Clean dependency install (Node 22) | `npm ci --no-audit --no-fund` | 0 | PASS — 388 packages added; local OneDrive workspace took 15 min (GitHub-hosted SSD expected to be much faster); log `ci-reports/frontend-npm-ci.log` |
| TypeScript | `npm run typecheck` | 0 | PASS |
| ESLint | `npm run lint` | 0 | PASS (0 errors/warnings) |
| Node regression/security/brand suites | `node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=ci-reports/frontend-node-junit.xml <20 test files>` | 0 | PASS — 100/100 tests, 0 failures; JUnit XML 100 test cases |
| Next.js production build | `npm run build` with synthetic CI public env | 0 | PASS — compiled successfully, 82/82 static pages generated |
| Route/API/security-header smoke | `node tests/e2e_routes.mjs` | 0 | PASS — 53/53 routes HTTP 200 with security headers; validation and truthful offline `503` behavior passed after env correction |
| Backend dependency resolution/compile | `mvn -B -ntp -f backend/pom.xml -DskipTests test-compile` | 0 | PASS |
| Backend default test suite | `mvn -B -ntp -f backend/pom.xml test` | 0 | PASS — 40 tests, 0 failures, 0 errors, 0 skipped |
| Disposable PostgreSQL 17 verification | `scripts/test/run-disposable-postgres.ps1` (Windows counterpart of CI's `.sh`) | 0 | PASS — PG 17.8 cluster `p48-20261220184738-16894cc44e0f498f9678ed82b095a284`, guard 9/9, migration 1/1, Phase 26 integration 2/2; owned temp directory removed |
| POSIX PostgreSQL runner syntax | `bash -n scripts/test/run-disposable-postgres.sh` | 0 | PASS — actual Linux execution subsequently verified in GitHub-hosted run `50664637050` |
| GitHub-hosted Ubuntu CI | Actual GitHub Actions run `50664637050` on commit `527c382` | 0 | PASS — Security 17s, Frontend 1m6s, Backend 52s, PostgreSQL 1m4s, Acceptance Gate 5s |
| Production dependency audit | `npm audit --omit=dev --audit-level=high` | 0 | PASS — 0 vulnerabilities (initial attempt hit transient DNS `ENOENT`; retry succeeded) |
| Repository hygiene gate (positive) | `node scripts/ci/check-repository-hygiene.mjs` | 0 | PASS — 1,153 tracked files checked, 945 text files scanned, 0 prohibited paths, 0 secret-pattern matches |
| Repository hygiene gate (negative test) | Throwaway temp Git repo with `.env` containing synthetic token | 1 (expected failure) | PASS — correctly reported tracked env file and `github-token` pattern without printing token |
| Workflow YAML syntax | `js-yaml` parse of `.github/workflows/heroine-ci.yml` | 0 | PASS |
| Workflow topology assertions | Node assertion script for triggers, permissions, timeouts, needs, full-SHA action pins | 0 | PASS |
| Workflow shell syntax | All 24 extracted `run` blocks checked with Git Bash `bash -n` (GitHub expressions substituted) | 0 | PASS |
| Action pin verification | `git ls-remote --tags` against upstream action repositories | 0 | PASS — all pinned SHAs match reviewed release tags |
| Action input contract validation | Fetched each pinned action's `action.yml` from raw.githubusercontent.com and checked every `with:` key used in the workflow against declared inputs | 0 | PASS — all 4 actions run on Node 24 and declare every input used |
| Workflow security scan | Pattern scan for `secrets.`, `pull_request_target`, write permissions, `persist-credentials: true`, self-hosted, remote pipe-to-shell | 0 | PASS — no high-risk patterns; only safe `job.status` expressions occur in run blocks |
| Whitespace/diff review | `git diff --cached --check`, `git diff --check`, and `git diff --check origin/main -- . ':(exclude)docs'` | 0 | PASS — staged/worktree changes and non-docs changes clean; all-files scan flags only pre-existing legacy trailing spaces under `docs/`, matching workflow exclusion |
| Git diff summary | `git diff --cached --stat` | 0 | PASS — 6 reviewed files (see below) |

### Frontend test suite coverage

The 20 locally executed Node test files (excluding only the guard-protected PostgreSQL integration suite handled in its dedicated job) included:

- `api_client`, `integrity`, Phase 17/18 business/client and admin tests
- `phase19_motion` (motion/accessibility source checks)
- `phase19_notification_client`, `phase20_configurator`, `phase21_commerce`
- `phase23_operations_rbac`, `phase24_odisha_otp`, `phase25_customer_journey`
- `phase26_transaction_integrity`, `phase27_failure_injection`
- `phase35_pr1_remediation`, `phase38_pricing_and_proxy`
- `phase48_1_hardening`, `phase48_1_payment_settlement`, `phase48_disposable_postgres_guard`
- `phase49_odisha_brand`, `resend_email`

Result: **100 tests, 100 passed, 0 failed**. JUnit report: `ci-reports/frontend-node-junit.xml` (100 test cases, 0 failures).

### Build and smoke evidence

- Build log: `ci-reports/frontend-build.log` — `Compiled successfully`, `Generating static pages ... (82/82)`.
- Smoke log: `ci-reports/frontend-e2e-routes.log`:
  - `All 53 routes returned HTTP 200 + security headers verified`
  - `API validation & truthful 503 backend-offline failure verified cleanly.`

### PostgreSQL evidence

- Run ID: `p48-20261220184738-16894cc44e0f498f9678ed82b095a284`
- Cluster: fresh PostgreSQL `17.8`, UTF8, loopback random non-5432 port, random DB name/password
- Guard: `tests/phase48_disposable_postgres_guard.test.mjs` — 9 tests, 9 pass
- Migration: `PostgresMigrationVerificationTest` — 1 test, 0 failures
- Integration: `tests/phase26_postgres_integration.test.mjs` — 2 tests, 2 pass
- Cleanup message: `Disposable PostgreSQL run completed and its owned temporary directory was removed.`
- A pre-existing older temp directory from 18 December remained untouched; the Phase 50.2 run removed its own directory.

### GitHub-hosted PostgreSQL evidence (run 50664637050)

- Hosted PostgreSQL version: `17.12 (Ubuntu 17.12-1.pgdg26.04+1)` from official PGDG on `ubuntu-latest`.
- Hosted run ID: `p48-20261220184209-be839bbadab5b80aa74bbaa6616c1514`
- Guard: 9 tests, 9 pass, 0 fail
- Migration: `PostgresMigrationVerificationTest` — 1 test, 0 failures, 10.50s
- Integration: `tests/phase26_postgres_integration.test.mjs` — 2 tests, 2 pass, 0 fail
- Cleanup message: `Disposable PostgreSQL run completed and its owned temporary directory was removed.`
- Hosted artifacts verified: frontend JUnit 100 test cases/0 failures; backend 40 tests/0 failures; PostgreSQL log/cleanup marker; security audit `found 0 vulnerabilities`; repository hygiene 1,153 tracked files/945 text files/0 violations; changed-file whitespace diff log 0 bytes.

## Failures encountered and resolution

| Failure | Observation | Resolution |
| --- | --- | --- |
| Route smoke returned `401 !== 503` | Initial workflow job env had `HEROINE_REQUIRE_OTP_GRANT=true`; `/api/test-rides` returned `401` before offline proxy path | Removed job-level OTP/proxy override; kept synthetic public build env only; test was not weakened; rerun passed 53/53 + offline checks |
| `mvn dependency:go-offline` exit 1 after ~6.5 min | Transient DNS resolution failure for `repo.maven.apache.org` while resolving transitive `com.google.code.gson:gson-parent:2.10.1` | Replaced brittle step with `mvn ... -DskipTests test-compile`; dependency resolution/compile passed; `mvn test` passed 40/40 |
| First `npm audit` exit 1 | Transient DNS `getaddrinfo ENOENT registry.npmjs.org` | Retried after DNS recovered; 0 vulnerabilities |
| Old v4 actions Node 20 deprecation warnings on prior remote runs | GitHub forced old actions to Node 24 with warnings | Upgraded to current stable Node 24 actions with verified full-SHA pins |
| Workflow structure assertion initially used wrong YAML property name | Validation script looked up `timeout_minutes` instead of YAML `timeout-minutes` | Corrected validation script; workflow itself was valid and all timeouts are set |
| First GitHub-hosted PostgreSQL job failed (`50664323810`) | `pg_ctl: could not start server`; PGDG Linux defaults Unix socket to `/var/run/postgresql`, not writable by non-root runner | Added `-k "$run_root"` and startup server-log diagnostics in `scripts/test/run-disposable-postgres.sh`; committed `527c382`; rerun `50664637050` passed 9/9 guard, 1/1 migration, 2/2 integration and cleanup |

## GitHub Actions execution status

- Owner approved commit and push. Commit `ec451170a67dd5306f7cfc2b9ab7b255019070a4` was pushed to `feat/phase49-odisha-wide-brand-transformation`.
- **First GitHub-hosted run [`50664323810`](https://github.com/Himansu-Nayak/HEROINE-EV/actions/runs/50664323810):** Security, Frontend, and Backend passed; PostgreSQL failed at startup due to the Linux Unix-socket directory; Acceptance Gate correctly failed closed.
- Fix commit `527c382ed90d9af1cd956806939f1b2498e28588` was pushed with the run-owned socket fix.
- **Second GitHub-hosted run [`50664637050`](https://github.com/Himansu-Nayak/HEROINE-EV/actions/runs/50664637050): SUCCESS** — all four mandatory jobs and `CI Acceptance Gate` passed, with job times Security 17s, Frontend 1m6s, Backend 52s, PostgreSQL 1m4s, Acceptance Gate 5s. Artifacts uploaded: `frontend-ci-reports`, `backend-ci-reports`, `postgres-17-reports`, `security-hygiene-reports`.
- Earlier unrelated runs of the old workflow on `chore/heroine-ci-bootstrap` failed on the old `zod <4.6.6` advisory; current lockfile resolves `zod@4.6.7` and hosted `npm audit` reports 0 vulnerabilities.

## Git, secret, artifact, and remote hygiene

- Working branch `feat/phase49-odisha-wide-brand-transformation` was pushed to origin; code commits are `ec45117` (Phase 50.2 CI/docs/hygiene) and `527c382` (Linux PostgreSQL socket fix). Documentation evidence updates are committed on the same branch.
- `artifacts/phase-49/` remains untracked and untouched.
- Ignored local files (`backend/.env`, database `.dump` backups, `.next/`, `node_modules/`, `backend/target/`, TypeScript build info, empty `.tmp-*` directories) remain ignored and were never committed.
- Reviewed tracked changes include `.github/workflows/heroine-ci.yml`, `.gitignore`, `scripts/ci/check-repository-hygiene.mjs`, `scripts/test/run-disposable-postgres.sh`, and the three Phase 50.2 docs.
- No secrets, production credentials, keys, dumps, tokens, or generated report artifacts were committed; hosted hygiene gate confirmed 0 violations.
- No Hostinger SSH, VPS modification, production deployment, database migration, service restart, DNS/Nginx change, branch protection change, merge to `main`, or force push occurred.

## Remaining limitations / external verification

1. Branch protection/ruleset settings remain documented recommendations only; current `main` is unprotected and has no rulesets, and applying protections requires separate explicit owner approval.
2. The workflow intentionally does not deploy, merge to `main`, or use production credentials; production infrastructure remains untouched.
3. Required status-check names can now be configured from observed successful contexts (`Frontend CI`, `Backend CI (Java 21)`, `PostgreSQL 17 Migration & Integration`, `Security & Supply-Chain Hygiene`, `CI Acceptance Gate`) if the owner approves branch protection after merging the workflow.

## Approval and final state

- Owner approval for commit and push was provided; those actions were completed for the feature branch only.
- No approval was requested or inferred for branch protection, merge to `main`, or production changes; none were applied.
- Phase 50.2 CI is implemented and verified successfully on both local CI-equivalent execution and real GitHub-hosted Actions run `50664637050`.
