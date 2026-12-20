# Phase 50.2 — CI Architecture

**Date:** 20–21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline commit:** `f0575e4062eaf38aa7da0cae94f85418b93bf801`
**Workflow:** `.github/workflows/heroine-ci.yml`

## Scope

This phase implements GitHub Actions Continuous Integration and automated quality gates only. No production infrastructure, DNS, Nginx, VPS, database migration, Hostinger deployment, `main` merge, or force push was performed; Git commits and pushes were limited to the owner-approved Phase 50.2 changes on the feature branch.

The existing single workflow was extended instead of adding overlapping workflows. It uses only official GitHub-maintained actions, pinned to full commit SHAs, with no self-hosted runners and no third-party actions.

## Verified repository baseline

- `git branch --show-current`: `feat/phase49-odisha-wide-brand-transformation`
- `git rev-parse HEAD`: `f0575e4062eaf38aa7da0cae94f85418b93bf801`
- `git remote -v`: `origin https://github.com/Himansu-Nayak/HEROINE-EV.git`
- GitHub repository API: `default_branch=main`, repository visibility `public`, no rulesets, `main` not protected.
- GitHub Actions API: Actions enabled with `allowed_actions=all`, `sha_pinning_required=false`, default workflow token permissions `read`, and `can_approve_pull_request_reviews=false`.
- Repository has no `CODEOWNERS` file and no separate configured production branch; `main` is the default/production branch and `origin/main` is at `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`.
- Existing branch naming in the repository uses `main`, `feat/*`, `rc/*`, and `chore/*`.

## Workflow triggers

| Event | Configuration | Purpose |
| --- | --- | --- |
| `push` | `main`, `feat/**`, `rc/**`, `chore/**` | Validate pushes to the production branch and relevant feature/release/chore branches |
| `pull_request` | `opened`, `synchronize`, `reopened`, `ready_for_review` | Validate every pull request and update |
| `workflow_dispatch` | Enabled | Allow an owner/maintainer to run the full CI manually |

Tags and unrelated branch names do not trigger this workflow unnecessarily.

## Permissions, concurrency, and action supply chain

- Top-level permission is `contents: read` only. No write permissions are granted to the workflow.
- No repository or environment secrets are referenced. All test values are synthetic, non-secret placeholders supplied only to test processes.
- Concurrency uses `${{ github.workflow }}-${{ github.event_name }}-${{ github.ref }}` with `cancel-in-progress: true`, preventing overlapping runs for the same event/ref while keeping pull-request checks independent from branch-push checks.
- `actions/checkout` uses `persist-credentials: false` so the token is not left in local Git configuration.
- No `pull_request_target`, no secret interpolation in shell commands, no untrusted input used as shell code, and no privileged self-hosted runners.
- Actions are pinned to commit SHAs whose upstream release tags were verified with `git ls-remote`:

| Action | Version | Pinned commit SHA | Runtime |
| --- | --- | --- | --- |
| `actions/checkout` | `v7.0.1` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | Node 24 |
| `actions/setup-node` | `v7.2.0` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | Node 24 |
| `actions/setup-java` | `v6.3.0` | `d1374f8ac74474200d16ef8ecee22c7ae7a51880` | Node 24 |
| `actions/upload-artifact` | `v7.0.2` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | Node 24 |

These replace the previous v4 pins that emitted GitHub Actions Node 20 deprecation warnings. Action inputs used by this workflow (`persist-credentials`, `fetch-depth`, `node-version-file`, `cache`, `cache-dependency-path`, `distribution`, `java-version`, `name`, `path`, `if-no-files-found`, `retention-days`) were checked against each pinned action's `action.yml`.

## Job topology

| Job ID | Display name | Timeout | Needs | Responsibility |
| --- | --- | --- | --- | --- |
| `frontend-ci` | `Frontend CI` | 20 min | - | Node 22 install, typecheck, ESLint, Node tests, Next.js build, route/API/security-header smoke test |
| `backend-ci` | `Backend CI (Java 21)` | 20 min | - | Maven dependency resolution/test compile and default backend tests |
| `postgres-17-integration` | `PostgreSQL 17 Migration & Integration` | 30 min | - | Disposable PostgreSQL 17 guard, migration verification, and Phase 26 integration tests |
| `security-hygiene` | `Security & Supply-Chain Hygiene` | 15 min | - | Production dependency audit, tracked-file secret/artifact checks, changed-file whitespace check |
| `ci-acceptance-gate` | `CI Acceptance Gate` | 5 min | `frontend-ci`, `backend-ci`, `postgres-17-integration`, `security-hygiene` | Fail closed unless every mandatory job result is exactly `success` |

The four validation jobs run independently so their results are visible separately; the gate runs with `if: always()` so a failed, cancelled, or skipped mandatory job still produces an explicit failed gate.

## Frontend quality gates

`frontend-ci` uses Node 22 from `.nvmrc` (`22`), `npm ci` with npm caching, and runs the repository's actual scripts:

1. `npm run typecheck` (`tsc --noEmit`)
2. `npm run lint` (`eslint .`)
3. All `tests/*.test.mjs` files except `tests/phase26_postgres_integration.test.mjs`, discovered deterministically with `find | sort`, run with both the `spec` reporter and Node's `junit` reporter. This includes the Phase 48 hardening/payment regression suites, Phase 49 Odisha brand/network-truth tests, motion/accessibility source tests, and security regression suites.
4. `npm run build` with synthetic CI-safe environment values:
   - `NEXT_PUBLIC_SITE_URL=https://heroineev.com`
   - `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:58123/api/v1`
   - `NEXT_PUBLIC_PROTOTYPE_MODE=false`
5. `node tests/e2e_routes.mjs`, which runs the built Next.js server with its own synthetic `SMOKE_ENV`, verifies 53 routes return HTTP 200 plus security headers, and verifies validation and truthful backend-offline behavior.

`HEROINE_REQUIRE_OTP_GRANT` is not set at job level because the offline route smoke test expects the backend-offline `503` path; setting it job-wide makes `/api/test-rides` return `401` before proxy forwarding. The CI build still uses only non-secret public environment values.

## Backend quality gates

`backend-ci` uses Temurin Java 21 and Maven with `backend/pom.xml` dependency caching:

1. `mvn -B -ntp -f backend/pom.xml -DskipTests test-compile` resolves the dependencies needed by the build and compiles main/test sources.
2. `mvn -B -ntp -f backend/pom.xml test` runs the default Maven profile, which covers unit, production configuration guard, security, notification, payment, and integration tests. The `disposable-postgres` group remains excluded from the default profile by `backend/pom.xml` and is executed in the dedicated PostgreSQL job.

A `dependency:go-offline` step was intentionally not kept: it is brittle when a transitive optional POM cannot be resolved and is unnecessary once the build itself resolves its real compile/test dependencies. The `test-compile` step passed locally.

## PostgreSQL 17 integration testing

The workflow installs PostgreSQL 17 server/client binaries from the official PGDG repository on `ubuntu-latest`, sets up Java 21 and Node 22, installs npm dependencies, and executes the repository's Linux runner:

```bash
bash scripts/test/run-disposable-postgres.sh
```

The runner and its Windows counterpart `scripts/test/run-disposable-postgres.ps1`:

- create a fresh, run-owned PostgreSQL 17 cluster under a unique temporary directory keyed by `p48-<timestamp>-<random hex>` run ID;
- listen only on a random loopback (`127.0.0.1`) port and refuse port `5432`;
- place the Linux Unix socket inside the run-owned temporary directory (`-k "$run_root"`) rather than the non-writable system `/var/run/postgresql`, and print the server log if startup fails;
- generate random database names, passwords, and test secrets for each run;
- verify server identity/version/encoding before running tests;
- write an ownership marker containing the run ID and data directory;
- run `tests/phase48_disposable_postgres_guard.test.mjs`, the Maven `PostgresMigrationVerificationTest` under the `disposable-postgres` profile, and `tests/phase26_postgres_integration.test.mjs`;
- use a trap/`finally` cleanup path that stops the cluster and removes only the owned temporary directory even when tests fail;
- refuse to run if inherited `DATABASE_URL`, `PG*`, or `SPRING_DATASOURCE_URL` variables are present.

No production database, production credentials, or production network target is used. The job is isolated on its own ephemeral GitHub-hosted runner and does not share services with other jobs.

## Reporting and failure behavior

| Job | Artifact | Contents |
| --- | --- | --- |
| `frontend-ci` | `frontend-ci-reports` | npm install/typecheck/lint/Node-test/build/route-smoke logs and `frontend-node-junit.xml` |
| `backend-ci` | `backend-ci-reports` | dependency-resolution/test logs and `backend/target/surefire-reports/` |
| `postgres-17-integration` | `postgres-17-reports` | disposable PostgreSQL log and `backend/target/surefire-reports/` |
| `security-hygiene` | `security-hygiene-reports` | `npm audit`, repository hygiene, and whitespace-check logs |

Artifacts are uploaded with `if: always()` and retained for 7 days so logs remain available after failures. Each job writes a concise `$GITHUB_STEP_SUMMARY` with the job status and where to find logs or JUnit output. Every pipeline `run` step uses `set -euo pipefail` and captures build/test/audit output with `tee` (or direct file output) so a failing command still fails the step while its output is retained for artifacts.

The `security-hygiene` job runs:

1. `npm audit --omit=dev --audit-level=high` against the lockfile.
2. `node scripts/ci/check-repository-hygiene.mjs`, a dependency-free cross-platform Node script that:
   - checks all Git-tracked paths for prohibited environment files (except `.env.example` variants), database dumps, key/certificate material, dependency/build output, and generated CI/QA reports;
   - scans tracked text files for high-confidence secret patterns (private key blocks, GitHub tokens, AWS access keys, Stripe/Razorpay live keys, Resend keys, webhook signing secrets, Slack tokens);
   - reports only rule name, path, and line number, never the matched value.
3. A changed-file whitespace check using `git diff --check` against the appropriate base commit for pull requests, pushes, and manual runs. The `docs/` directory is excluded because legacy historical reports contain intentional Markdown trailing-space line breaks; this new phase's code, scripts, workflow, and reports are still checked locally with `git diff --cached --check`.

The acceptance gate fails unless all four mandatory jobs return `success`; skipped, cancelled, or failed jobs fail the gate.

## Branch protection recommendations for `main`

### Current observed state (read-only inspection)

| Setting | Current state |
| --- | --- |
| Default branch | `main` |
| `main` protected | No (GitHub API HTTP 404: branch not protected) |
| Rulesets | None (`[]`) |
| Required pull request reviews | None |
| Required status checks | None |
| Force pushes allowed | Yes by default (unprotected) |
| Branch deletion allowed | Yes by default (unprotected) |
| Actions permissions | Enabled, `allowed_actions=all`, `sha_pinning_required=false` |
| Default workflow permissions | `read` |
| `delete_branch_on_merge` | `false` |
| Merge methods enabled | merge commit, squash, rebase |
| Repository visibility | Public |

No settings were changed in this phase.

### Recommended settings (owner approval required before applying)

| Protection | Recommendation |
| --- | --- |
| Require pull request before merging | Enabled for `main` |
| Required approvals | At least 1 approving review; dismiss stale approvals on new pushes; require approval of most recent push where team size permits |
| Required status checks | Require `Frontend CI`, `Backend CI (Java 21)`, `PostgreSQL 17 Migration & Integration`, `Security & Supply-Chain Hygiene`, and `CI Acceptance Gate`; require branches to be up to date before merge |
| Force pushes | Blocked (`allow_force_pushes=false`) |
| Branch deletion | Blocked (`allow_deletions=false`) |
| Administrator bypass | Disallow bypass / enforce for administrators once the owner is comfortable with the gate |
| Conversation resolution | Require all review conversations resolved before merge |
| Linear history | Optional; enable if the owner prefers squash/rebase-only history |
| Ruleset / branch protection application order | A successful GitHub-hosted run now exists (run `50664637050`) so the check contexts are known; after this workflow is approved and merged into `main`, apply required checks only with separate owner approval |
| Action pinning policy | After the workflow is merged, consider enabling repository/org `sha_pinning_required`; all action references in this workflow already use full commit SHAs |
| Branch cleanup | Optionally enable `delete_branch_on_merge` for housekeeping; not a security requirement |

Until these protections are applied, the presence of a green CI run does not itself prevent direct pushes, force pushes, or branch deletion on `main`.

## Verified GitHub-hosted execution

The workflow executed on GitHub-hosted `ubuntu-latest` runners in run [`50664637050`](https://github.com/Himansu-Nayak/HEROINE-EV/actions/runs/50664637050) (commit `527c382ed90d9af1cd956806939f1b2498e28588`) and all four mandatory jobs plus the acceptance gate passed. An earlier run (`50664323810`) correctly failed closed when PostgreSQL could not start because the Linux Unix socket defaulted to `/var/run/postgresql`; that was fixed by using `-k "$run_root"` and improving startup diagnostics.

## Limitations

- Branch protection settings are recommendations only and remain unapplied until separate explicit owner approval; applying them was outside this phase's implementation scope.
- The workflow intentionally runs no deployment step, holds no production credentials, and does not merge to `main`.
- Local workstation runs use Windows; Linux-specific execution is verified by the actual GitHub-hosted run rather than the local Windows runner.
