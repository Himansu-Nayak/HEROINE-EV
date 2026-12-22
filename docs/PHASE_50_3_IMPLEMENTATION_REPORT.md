# Phase 50.3 - Implementation Report

**Date:** 21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline HEAD:** `c7e358d371e6ac18fc0168b2523b8c2e242aa75c`
**Production branch:** `main` (`origin/main` `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`)
**Production target:** `srv2000528` (`200.97.161.128`), `https://heroineev.com`

## Completion classification

**CONDITIONALLY COMPLETE**

The deployment implementation, security controls, documentation, and local
simulation verification are complete. Production enablement is intentionally
**not** complete and remains blocked on separate owner approvals:

1. review/approval to commit and push these changes and merge them to `main`;
2. creation of the protected `production` GitHub Environment, secrets, and
   repository variables;
3. owner-approved execution of `deployment/host/provision-host.sh` on the VPS;
4. a separate approval for the first live deployment.

No production deployment, host modification, service restart, database
migration/restore, Nginx/DNS change, or secret replacement was performed in
Phase 50.3. The pipeline is dry-run by default and fails closed until those
approvals are in place.

## Files added or changed

All Phase 50.3 files are currently **untracked** in the working tree; nothing was
committed or pushed.

| File | Purpose |
| --- | --- |
| `.github/workflows/heroine-deploy.yml` | Main-only, CI-gated production deployment workflow with release gate, build, artifact verification, read-only dry-run, and gated live deploy |
| `.gitattributes` | Forces LF for shell, workflow, env, systemd, SQL, and Docker files executed/parsed on Linux |
| `deployment/config/deploy.env` | Non-secret deployment configuration (layout, services, ports, DB, health, retention) |
| `deployment/scripts/lib/common.sh` | Shared logging, config loading, dry-run helpers, release/SHA validation, JSON helpers, locking, state |
| `deployment/scripts/lib/jar.mjs` | Dependency-free jar inspection using only Node.js built-ins (info/migrations/verify) |
| `deployment/scripts/preflight.sh` | Read-only host identity, sudo, directory, runtime, disk, database, and endpoint preflight |
| `deployment/scripts/check-artifacts.sh` | Release metadata, frontend build, Node/SWC, jar SHA-256, Java 21, Spring Boot, prod config, and migration checks |
| `deployment/scripts/check-migrations.sh` | Read-only Flyway gate; fails closed on failed/drifted/pending migrations |
| `deployment/scripts/backup-db.sh` | Verified pre-deployment PostgreSQL backup with checksum sidecar and retention |
| `deployment/scripts/activate.sh` | Atomic `current` symlink switch and previous/current state recording |
| `deployment/scripts/health-check.sh` | Activation, systemd, frontend, backend, database, and public HTTPS checks |
| `deployment/scripts/rollback.sh` | Application-only rollback; never restores or reverts the database |
| `deployment/scripts/prune-releases.sh` | Retention for managed release IDs only; legacy releases always preserved |
| `deployment/scripts/deploy.sh` | Orchestrator: preflight, artifacts, migration gate, backup, activation, restart, health, rollback, state, retention |
| `deployment/scripts/remote-receive.sh` | Host-side bundle verification and atomic release staging |
| `deployment/host/provision-host.sh` | Reviewed, unexecuted, dry-run-default one-time host preparation |
| `deployment/host/backup-role.sql` | Least-privilege PostgreSQL backup role grants |
| `deployment/host/heroine-ev-backend.service` | Backend systemd unit resolving the jar through `current` |
| `deployment/host/heroine-ev-frontend.service` | Frontend systemd unit replacing root PM2 `heroine_ev` |
| `deployment/host/heroine-deploy.sudoers` | Narrow sudoers rule for the two HEROINE-EV services only |
| `deployment/README.md` | Deployment asset overview, safety model, and script usage |
| `docs/PHASE_50_3_VPS_DISCOVERY_REPORT.md` | Verified read-only host discovery |
| `docs/PHASE_50_3_CICD_ARCHITECTURE.md` | Pipeline, security, release, database, and rollback architecture |
| `docs/PHASE_50_3_DEPLOYMENT_RUNBOOK.md` | Owner enablement, deployment, rollback, and troubleshooting runbook |
| `docs/PHASE_50_3_IMPLEMENTATION_REPORT.md` | This implementation report |
| `docs/PHASE_50_3_QA_REPORT.md` | Executed verification evidence, limitations, and classification |

No product source code, backend business logic, database migration, existing
release directory, production configuration, or existing backup was modified.

## Implementation details

### 1. Main-only, CI-gated workflow

`.github/workflows/heroine-deploy.yml` has two triggers:

- `workflow_run` for `HEROINE-EV CI`, type `completed`, branches `[main]`;
- `workflow_dispatch` with `dry_run` (default `true`),
  `allow_pending_migrations`, and `confirm_sha`.

The `release-gate` job runs **without** the protected environment and fails
closed unless:

- repository variable `PRODUCTION_ENVIRONMENT_READY` is exactly `true`;
- the candidate commit is on `main` (trigger branch or `refs/heads/main`);
- the `HEROINE-EV CI` run on the exact commit succeeded;
- all five mandatory Phase 50.2 jobs succeeded: `Frontend CI`,
  `Backend CI (Java 21)`, `PostgreSQL 17 Migration & Integration`,
  `Security & Supply-Chain Hygiene`, and `CI Acceptance Gate`;
- manual live dispatch supplies `confirm_sha` equal to the commit SHA;
- live mode additionally has `PRODUCTION_DEPLOY_ENABLED=true`.

The `deploy` job uses `environment: production`, so the owner's required
reviewers gate access to the deployment secrets. Permissions are read-only
(`contents: read`; `actions: read` only in the gate), and the concurrency group
`heroine-ev-production-deploy` is non-cancelling.

### 2. Build on GitHub-hosted runners, ship immutable artifacts

The workflow builds on `ubuntu-latest` rather than on the VPS:

- **Backend:** Java 21 + Maven `package`; copies
  `heroine-ev-backend-0.1.0-SNAPSHOT.jar` and records its SHA-256.
- **Frontend:** Node 22 from `.nvmrc`; production build with
  `NEXT_PUBLIC_SITE_URL=https://heroineev.com`,
  `NEXT_PUBLIC_API_BASE_URL=https://heroineev.com/api/v1`,
  `NEXT_PUBLIC_PROTOTYPE_MODE=false`; `npm prune --omit=dev`; packs `.next`,
  `node_modules`, `public`, `src`, `package.json`, `package-lock.json`,
  `next.config.ts`, and `tsconfig.json`.
- **Metadata:** `release.json` records schema, release ID, commit SHA, source
  ref, CI/workflow run IDs, build timestamp, tool versions, Next.js version and
  build ID, artifact SHA-256 values, and public build env.
- **Bundle:** internal `SHA256SUMS`, deployment scripts, and config; packed as
  `bundle.tar.gz` with an outer SHA-256.

The VPS's Node 20.20.2 is sufficient to run Next.js 16 but not used for builds;
preflight requires Node >= 20.9 and warns when it is not 22.

### 3. Dry-run by default

With `PRODUCTION_DEPLOY_ENABLED` unset/false, every run is a read-only dry run.
The workflow performs only:

- a streamed remote `preflight.sh --dry-run` (no file writes);
- a read-only `SELECT` of `flyway_schema_history`;
- a local artifact migration list and comparison;
- log/summary generation and SSH material cleanup.

It does not `scp`, stage a release, take a backup, change the symlink, restart a
service, write state, run a migration, change Nginx/DNS, or replace a secret.
`deploy.sh --dry-run` follows the same rule and prints the planned write steps
with `[dry-run]` prefixes.

### 4. Release-based deployment and safe activation

- New release IDs: `YYYYMMDDTHHMMSSZ-<first 12 SHA chars>`.
- `remote-receive.sh` verifies the outer bundle checksum, required members,
  internal `SHA256SUMS`, and `release.json` release ID/SHA before extracting.
- It stages under `releases/.staging-<id>-$$`, applies group ownership and
  permissions, then publishes with an atomic `mv`; an existing release
  directory is never overwritten.
- `activate.sh` records `previous_release`/`current_release`, then swaps
  `current` using `ln -sfn` to a temporary name and `mv -Tf` over the old
  symlink, then resolves the result.
- `deploy.sh` rejects an already-active release and acquires a `mkdir`-based
  lock (with stale-PID handling) for live runs only.
- `prune-releases.sh` only considers new-style managed IDs and always preserves
  the active, previous, last-good, and state-referenced releases plus the newest
  `RELEASE_RETENTION` (default 5). Legacy `v1.0.0-rc1-a487139` and
  `phase48-18b14a0` are never candidates for deletion.

### 5. Database safety

- `check-migrations.sh` reads the jar's migration list using
  `deployment/scripts/lib/jar.mjs` (Node built-ins, no `unzip`) and reads
  `flyway_schema_history` with the read-only backup role. It never applies
  migrations.
- It fails closed on a failed migration row, a version applied in the database
  but missing from the artifact, a description mismatch, pending migrations
  without an exact allowlist, or an allowlist that is not exactly the pending
  set.
- Pending migrations require the owner to pass the exact versions in
  `allow_pending_migrations`; the release gate rejects any other value.
- `backup-db.sh` runs before activation and aborts on `pg_dump` failure, a file
  smaller than 4096 bytes, `pg_restore -l` failure, zero `TABLE DATA` entries,
  missing checksum sidecar, or final verification failure. Backups are written
  to a temporary file, verified, `chmod 600`, renamed, and checksummed.
- Rollback never restores the database. `pg_restore` is used only with `-l` to
  verify that a backup archive is readable.
- `rollback.sh` compares the target jar's migrations with the database and
  refuses a schema-ahead rollback unless the operator explicitly passes
  `--allow-schema-ahead`; automatic rollback passes it only when pending
  migrations were owner-approved for the failed deploy. If either the target
  jar's migration list or the database migration history cannot be read, the
  rollback refuses instead of skipping the check. In all cases, no database
  change is made.

### 6. Health checks and rollback

`health-check.sh` verifies the active release symlink, both systemd units, the
frontend on `127.0.0.1:3003` (HTTP 200 plus `X-Content-Type-Options: nosniff`),
backend actuator health and `/api/v1/vehicles` on `127.0.0.1:8083`, exact
database migration equality with the release jar, and public HTTPS endpoints
resolved to loopback. Timeouts are configurable in `deploy.env`.

If restart or health checks fail, `deploy.sh` invokes `rollback.sh` for the
recorded previous release. Rollback restores the application release, restarts
only the two HEROINE-EV services, reruns health checks, and records
`rollback_from`, `rollback_target`, and `last_rollback_at`. The database is
never restored or reverted.

### 7. Host provisioning assets (not executed)

`deployment/host/provision-host.sh` is intentionally unexecuted. It is
dry-run by default and requires `--apply` plus an interactive confirmation
unless `--yes` is supplied. It prepares:

- a dedicated key-only `heroine-deploy` account (member of `heroine-ev`, no
  general sudo);
- `/opt/heroine-ev` permissions and the `current` symlink seeded to the existing
  rc1 release;
- `heroine-ev-backend.service` (paths through `current`) and
  `heroine-ev-frontend.service`, migrating the frontend off root PM2
  `heroine_ev`;
- a `visudo`-validated sudoers drop-in limited to start/stop/restart of the two
  HEROINE-EV units;
- a read-only `heroine_ev_backup` PostgreSQL role (`pg_read_all_data` +
  `CONNECT`) and a 0600 credential file, with the password set via stdin rather
  than command-line arguments;
- optional sshd hardening (`PasswordAuthentication no`,
  `PermitRootLogin prohibit-password`) only with `--harden-sshd`.

Its post-provision verification runs `preflight.sh` as `heroine-deploy` from a
temporary deploy-readable copy, so a root-only checkout does not cause a false
failure.

### 8. Security and secret handling

- Deploy key and pinned `known_hosts` are written under
  `$RUNNER_TEMP/heroine-ssh` with mode `0600`, used with
  `StrictHostKeyChecking=yes`, `UserKnownHostsFile`, `BatchMode=yes`, and
  `IdentitiesOnly=yes`, and removed in an `if: always()` step.
- Only the five expected `HOSTINGER_VPS_*` secrets are referenced; no secret
  values are echoed, and `set -x` is not used.
- `HOSTINGER_VPS_USER=root` is refused unless repository variable
  `HEROINE_ALLOW_ROOT_DEPLOY=true` is explicitly set.
- Deployment scripts run as the non-root `heroine-deploy` account and invoke
  only `sudo -n /usr/bin/systemctl start|stop|restart` for the two units.
- Existing env files and database credentials are inspected by key name and
  metadata only; their values are never printed.

### 9. Defects found and fixed during verification

Local simulation exposed and corrected:

- `check-artifacts.sh` validated the 64-character jar SHA-256 with the 40-char
  SHA validator; added `validate_sha256()` and used it for
  `backend_jar_sha256`.
- `activate.sh` and `deploy.sh` declared an empty `local` name
  (`local ... ""`), which emits `not a valid identifier`; removed the empty
  argument.
- `remote-receive.sh` had a duplicate `mkdir` argument and a misleading
  root-run usage comment; both corrected.
- The host provisioning post-check now stages a deploy-readable copy for the
  `heroine-deploy` preflight instead of relying on root-only paths.
- The workflow validation script was adjusted for shell-expression matching;
  this is test tooling only, not deployment behavior.

## What was deliberately not done

- No commit or push of Phase 50.3 files.
- No merge to `main`.
- No `provision-host.sh` execution (`--apply` or dry run on the VPS).
- No GitHub Environment, secret, or variable creation/change.
- No live deployment or dry-run against the VPS from GitHub Actions.
- No service restart, symlink change, backup, migration, database restore,
  Nginx/DNS change, or sshd hardening.
- No modification of OHO TECH, MECT, `heroine_ev_rehearsal_18b14a0`, legacy
  releases, existing backups, or other tenants.

## Next steps (all owner-gated)

1. Review this implementation and the QA evidence.
2. Approve commit/push and a reviewed merge to `main`.
3. Create the protected `production` environment, set the five secrets, and set
   `PRODUCTION_ENVIRONMENT_READY=true`.
4. Approve and run `deployment/host/provision-host.sh` during a maintenance
   window (dry run first).
5. Run the first dry-run deployment from `main` and review logs.
6. Approve the first live deployment with `PRODUCTION_DEPLOY_ENABLED=true` and
   the exact commit SHA.
