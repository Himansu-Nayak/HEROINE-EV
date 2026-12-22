# Phase 50.2 — Implementation Report

**Date:** 20–21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline HEAD:** `f0575e4062eaf38aa7da0cae94f85418b93bf801`
**Workflow file:** `.github/workflows/heroine-ci.yml`

## Completion classification

**COMPLETE**

Implementation and verification are complete. All local CI-equivalent checks and the actual GitHub-hosted workflow run `50664637050` passed. Recommended branch-protection settings were documented only, as required; they remain unapplied pending separate owner approval.

## Files changed or added

| File | Change | Purpose |
| --- | --- | --- |
| `.github/workflows/heroine-ci.yml` | Modified | Production-grade GitHub Actions CI: triggers, least-privilege permissions, timeouts, pinned actions, frontend/backend/PostgreSQL/security jobs, reports, job summaries, and fail-closed acceptance gate |
| `scripts/ci/check-repository-hygiene.mjs` | Added | Cross-platform tracked-file hygiene gate for prohibited paths and high-confidence secret patterns |
| `scripts/test/run-disposable-postgres.sh` | Modified | Use a run-owned Linux Unix socket (`-k "$run_root"`) and print server log diagnostics when `pg_ctl` startup fails |
| `.gitignore` | Modified | Ignore generated `/ci-reports/` logs and JUnit output |
| `docs/PHASE_50_2_CI_ARCHITECTURE.md` | Added | CI architecture, triggers, job responsibilities, security model, reporting, branch protection recommendations |
| `docs/PHASE_50_2_IMPLEMENTATION_REPORT.md` | Added | This implementation report |
| `docs/PHASE_50_2_QA_REPORT.md` | Added | Executed verification evidence, limitations, and classification |

No product source code, database migration, backend business logic, production configuration, or existing local artifacts were modified.

## Implementation details

### Workflow triggers and controls

- Added `push` triggers for `main`, `feat/**`, `rc/**`, and `chore/**`.
- Added pull-request types `opened`, `synchronize`, `reopened`, and `ready_for_review`.
- Added `workflow_dispatch`.
- Preserved a single workflow file to avoid duplicate CI definitions.
- Set `permissions: contents: read` only.
- Added `persist-credentials: false` to every checkout.
- Added concurrency with cancel-in-progress scoped by workflow, event, and ref.
- Set job timeouts: frontend 20 min, backend 20 min, PostgreSQL 30 min, security 15 min, acceptance gate 5 min.

### Frontend CI

The frontend job uses Node 22 from `.nvmrc` and runs the actual repository scripts:

- `npm ci --no-audit --no-fund`
- `npm run typecheck`
- `npm run lint`
- All `tests/*.test.mjs` suites except `tests/phase26_postgres_integration.test.mjs`, with Node `spec` output and JUnit XML report generation
- `npm run build` with synthetic public CI environment values
- `node tests/e2e_routes.mjs`

All logs and the JUnit report are captured under `ci-reports/`, uploaded as the `frontend-ci-reports` artifact with `if: always()`, and summarized in `$GITHUB_STEP_SUMMARY`.

### Backend CI

The backend job uses Temurin Java 21 and Maven caching:

- `mvn -B -ntp -f backend/pom.xml -DskipTests test-compile` to resolve dependencies and compile main/test sources
- `mvn -B -ntp -f backend/pom.xml test` to execute the default test suite, including production config guard, security, payment, and integration tests
- Surefire XML/text reports and captured logs are uploaded as `backend-ci-reports` with `if: always()` and summarized.

### PostgreSQL 17 integration

The PostgreSQL job installs PostgreSQL 17 server/client binaries from the official PGDG apt repository on `ubuntu-latest`, sets up Java 21 and Node 22, installs dependencies, and runs `bash scripts/test/run-disposable-postgres.sh`.

The runner provisions an isolated temporary PostgreSQL 17 cluster with a random loopback non-5432 port, unique run ID, random database/password, ownership marker, and trap-based cleanup. On Linux, the Unix socket is placed inside the run-owned temporary directory (`-k "$run_root"`) so it does not depend on the host's non-writable `/var/run/postgresql`; startup failures print the server log before cleanup. It runs the guard test file, Maven migration verification under `disposable-postgres`, and the Phase 26 PostgreSQL integration tests. No production database or credentials are referenced.

### Security and reporting

The `security-hygiene` job runs:

- `npm audit --omit=dev --audit-level=high`
- `node scripts/ci/check-repository-hygiene.mjs`
- changed-file whitespace checking via `git diff --check` with `docs/` excluded for legacy historical Markdown trailing-space line breaks

`ci-acceptance-gate` depends on all four mandatory jobs and fails unless every result is `success`.

### Action pin updates

The previous v4 pins (which emitted GitHub Node 20 deprecation warnings on remote runs) were upgraded to reviewed current stable releases and pinned by full commit SHA:

- `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` (`v7.0.1`)
- `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (`v7.2.0`)
- `actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880` (`v6.3.0`)
- `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` (`v7.0.2`)

All four pins were verified against upstream tags with `git ls-remote` and the action inputs used by the workflow were checked against each pinned `action.yml`.

## Issues found and corrected during implementation

1. **Route smoke test failed with `401` instead of expected `503`.** The initial job-level environment set `HEROINE_REQUIRE_OTP_GRANT=true`, which made `/api/test-rides` fail closed with `401` before the offline-backend proxy path tested by `tests/e2e_routes.mjs`. The job-level OTP/proxy overrides were removed; only synthetic public `NEXT_PUBLIC_*` values remain for the build. The test was not weakened, and the subsequent build and route smoke test passed.
2. **`mvn dependency:go-offline` was brittle.** During local execution it failed to resolve a transitive Flyway/Gson parent POM because of a temporary DNS failure (`com.google.code.gson:gson-parent:2.10.1`). It was replaced with `test-compile`, which resolves the dependencies the actual build needs and passed locally. `mvn test` itself had already passed 40/40.
3. **Old v4 action pins emitted Node 20 deprecation warnings.** The workflow was updated to current Node 24-based stable releases with verified SHA pins.
4. **First GitHub-hosted run (`50664323810`) failed PostgreSQL startup.** Frontend, backend, and security jobs passed, but `pg_ctl` could not start the disposable PostgreSQL 17 cluster on `ubuntu-latest` because the Linux default Unix socket directory `/var/run/postgresql` is not writable by the non-root `runner` user. The script was updated to use `-k "$run_root"` and to print `postgres.log` on startup failure, then committed as `527c382ed90d9af1cd956806939f1b2498e28588`. The acceptance gate correctly failed closed on the first run.
5. **Second GitHub-hosted run (`50664637050`) passed completely.** All four mandatory jobs and the acceptance gate succeeded on commit `527c382ed90d9af1cd956806939f1b2498e28588`.

## Verification executed locally

Detailed commands, logs, counts, and limitations are in `docs/PHASE_50_2_QA_REPORT.md`. Summary:

- YAML syntax and workflow structure assertions: PASS
- Shell syntax for all extracted workflow run blocks and the POSIX PostgreSQL runner: PASS
- Frontend clean install (388 packages), typecheck, lint, Node suites, production build, and route/API/security-header smoke test: PASS under Node 22 (logged in `docs/PHASE_50_2_QA_REPORT.md`)
- Backend Maven dependency resolution/test compile and `mvn test`: PASS (40 tests, 0 failures/errors/skipped)
- Disposable PostgreSQL 17 guard, migration, and integration tests: PASS (9/9 guard, 1/1 migration, 2/2 integration; owned temp cluster removed)
- `npm audit --omit=dev --audit-level=high`: PASS (0 vulnerabilities)
- Repository hygiene gate positive and negative checks: PASS
- Git whitespace/diff checks and staged-file review: recorded in the QA report

## GitHub Actions execution status

- Owner approval was granted to commit and push. Commit `ec451170a67dd5306f7cfc2b9ab7b255019070a4` was pushed, followed by Linux PostgreSQL fix commit `527c382ed90d9af1cd956806939f1b2498e28588`.
- **Run `50664323810` (commit `ec45117`) failed closed:** `Security & Supply-Chain Hygiene` passed (20s), `Frontend CI` passed (52s), `Backend CI (Java 21)` passed (1m8s), `PostgreSQL 17 Migration & Integration` failed at `pg_ctl start`, and `CI Acceptance Gate` failed as designed.
- **Run [`50664637050`](https://github.com/Himansu-Nayak/HEROINE-EV/actions/runs/50664637050) (commit `527c382`) passed completely:**
  - `Security & Supply-Chain Hygiene` — success (17s)
  - `Frontend CI` — success (1m6s)
  - `Backend CI (Java 21)` — success (52s)
  - `PostgreSQL 17 Migration & Integration` — success (1m4s)
  - `CI Acceptance Gate` — success (5s)
- Hosted artifacts (`frontend-ci-reports`, `backend-ci-reports`, `postgres-17-reports`, `security-hygiene-reports`) were uploaded with logs and JUnit/Surefire reports.
- Earlier unrelated runs on `chore/heroine-ci-bootstrap` failed on the pre-remediation `zod <4.6.6` high-severity advisory; the current lockfile resolves `zod@4.6.7` and the hosted audit reports 0 vulnerabilities.

## Boundaries observed

- The owner approved commit and push for Phase 50.2; commits were pushed to `feat/phase49-odisha-wide-brand-transformation` only. No push to `main`, merge, or force push occurred.
- No Hostinger SSH connection, VPS modification, production deployment, production database migration, production service restart, DNS change, or Nginx change was performed.
- `artifacts/phase-49/` and other local artifacts were preserved untouched.
- Branch protection settings were inspected read-only and documented only; no repository settings or rulesets were changed.
- No secrets, credentials, dumps, or generated report artifacts were committed.
