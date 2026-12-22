# Phase 50.3 — CI/CD Architecture

**Date:** 21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Production branch:** `main`
**Production target:** `srv2000528` (`200.97.161.128`), `https://heroineev.com`
**Workflow:** `.github/workflows/heroine-deploy.yml`
**Deployment assets:** `deployment/`

## 1. Goals and constraints

Phase 50.3 adds a GitHub Actions deployment pipeline for HEROINE-EV that is:

- **Dry-run by default** — no production mutation until the owner explicitly
  enables live deploys.
- **Main-only** — feature branches can never trigger a production deployment.
- **CI-gated** — a deploy requires a successful `HEROINE-EV CI` run on the exact
  same commit with all five mandatory jobs green, including `CI Acceptance Gate`.
- **Least-privilege** — a dedicated non-root account (`heroine-deploy`), pinned
  SSH host verification, no password auth, no private keys in the repository or
  logs, and a sudoers rule limited to restarting the two HEROINE-EV services.
- **Release-based** — immutable per-release directories under
  `/opt/heroine-ev/releases/`, activated by an atomic `current` symlink swap.
- **Database-safe** — read-only migration gate that fails closed, a verified
  non-zero pre-deployment PostgreSQL backup, no destructive migrations, and no
  automatic database restore or schema rollback.
- **Reversible for the application only** — on restart or health-check failure,
  automatic rollback restores the previous application release and leaves the
  database untouched.
- **Non-disruptive to other tenants** — OHO TECH, MECT, Nginx site configs,
  Certbot, DNS, UFW, PostgreSQL server configuration, and other databases are
  never modified.

## 2. Workflow triggers and gates

### 2.1 Triggers

`.github/workflows/heroine-deploy.yml` has two triggers:

1. `workflow_run` — `HEROINE-EV CI`, type `completed`, branches `[main]`.
   Because the event only fires for `main`, feature-branch CI runs cannot enter
   the deploy workflow. This trigger becomes available once the workflow file
   exists on the default branch (`main`).
2. `workflow_dispatch` — manual execution with inputs:
   - `dry_run` (boolean, default `true`)
   - `allow_pending_migrations` (comma-separated exact Flyway versions; live only)
   - `confirm_sha` (full 40-char commit SHA; required for live)
   - the workflow only runs from `refs/heads/main`.

### 2.2 Permissions and concurrency

- Top-level `permissions: contents: read`.
- `release-gate` adds `actions: read` only (to read CI run/job conclusions).
- `deploy` has `contents: read` only.
- No write permissions anywhere in the workflow.
- Actions are pinned to full commit SHAs (same reviewed pins used by Phase 50.2):
  `actions/checkout@3d3c42e5…`, `actions/setup-java@d1374f8a…`,
  `actions/setup-node@8fccf151…`, `actions/upload-artifact@cf430e03…`.
- `concurrency`: group `heroine-ev-production-deploy`, `cancel-in-progress: false`
  so production deployments are serialized and never cancelled mid-run.

### 2.3 Release gate (runs without the `production` environment)

The `release-gate` job validates before any job references the protected
environment (avoiding GitHub auto-creating an unprotected environment):

1. **Environment readiness:** repository variable
   `PRODUCTION_ENVIRONMENT_READY` must equal `true`. The owner sets this only
   after creating the protected `production` environment (required reviewers +
   deployment branch policy `main`).
2. **Candidate commit and CI run:**
   - `workflow_run`: trigger branch `main`, same repository, conclusion
     `success`, CI event `push` or `workflow_dispatch`, path
     `.github/workflows/heroine-ci.yml`, valid 40-hex SHA.
   - `workflow_dispatch`: `github.ref` is `refs/heads/main`; finds the newest
     successful `HEROINE-EV CI` run on `main` for the checked-out SHA.
3. **CI run re-verification:** the run belongs to the same SHA, branch `main`,
   conclusion `success`, and workflow path.
4. **Mandatory CI jobs:** all five jobs from Phase 50.2 must be `success`:
   `Frontend CI`, `Backend CI (Java 21)`,
   `PostgreSQL 17 Migration & Integration`,
   `Security & Supply-Chain Hygiene`, and `CI Acceptance Gate`.
5. **Mode selection:**
   - `workflow_run`: live only when `PRODUCTION_DEPLOY_ENABLED == true`;
     otherwise `DRY_RUN=true`.
   - `workflow_dispatch`: uses `inputs.dry_run`; live requires
     `PRODUCTION_DEPLOY_ENABLED == true` **and** `confirm_sha == SHA`.
   - `allow_pending_migrations` is validated as numeric dot-separated versions
     and accepted only for live deploys.
6. **Release ID:** `YYYYMMDDTHHMMSSZ-<first 12 chars of the commit SHA>`
   (UTC timestamp from the gate step).

The `deploy` job has `needs: release-gate`, runs only when
`needs.release-gate.result == 'success'` and `gate_passed == 'true'`, and uses
`environment: production`. In this repository the protected environment is
intended to require manual reviewer approval before the job can access the
deployment secrets.

### 2.4 Repository configuration expected by the workflow

Secrets (environment `production`, or repository secrets used only by the
protected deploy job):

| Secret | Purpose |
| --- | --- |
| `HOSTINGER_VPS_HOST` | VPS hostname/IP (validated shape only) |
| `HOSTINGER_VPS_USER` | `heroine-deploy` (root refused unless explicitly allowed) |
| `HOSTINGER_VPS_SSH_KEY` | Private deploy key (written to `$RUNNER_TEMP`, mode 0600, removed after use) |
| `HOSTINGER_VPS_SSH_PORT` | Numeric SSH port (1–65535) |
| `HOSTINGER_VPS_SSH_KNOWN_HOSTS` | Pinned host key entry for strict host verification |

Variables:

| Variable | Effect |
| --- | --- |
| `PRODUCTION_ENVIRONMENT_READY` | `true` only after protected `production` environment exists; otherwise the gate fails before any environment reference |
| `PRODUCTION_DEPLOY_ENABLED` | `true` enables live deploys; unset/false forces read-only dry-run |
| `HEROINE_ALLOW_ROOT_DEPLOY` | Optional, default unset; setting `true` explicitly permits `HOSTINGER_VPS_USER=root` (not recommended) |

## 3. Pipeline stages

### 3.1 Build (GitHub-hosted `ubuntu-latest`)

The deploy job checks out the gated commit SHA with `persist-credentials: false`,
then builds with pinned toolchains:

1. **Backend (Java 21):** `mvn -B -ntp -f backend/pom.xml -DskipTests package`;
   copies `backend/target/heroine-ev-backend-0.1.0-SNAPSHOT.jar` to
   `dist/release/backend/app.jar`; records SHA-256.
2. **Frontend (Node 22 from `.nvmrc`):**
   - Production build env: `NEXT_PUBLIC_SITE_URL=https://heroineev.com`,
     `NEXT_PUBLIC_API_BASE_URL=https://heroineev.com/api/v1`,
     `NEXT_PUBLIC_PROTOTYPE_MODE=false`.
   - `npm ci --no-audit --no-fund`, `npm run build`, `npm prune --omit=dev`.
   - Packs `.next`, `node_modules`, `public`, `src`, `package.json`,
     `package-lock.json`, `next.config.ts`, `tsconfig.json` into
     `dist/frontend.tar.gz`. `src` and `tsconfig.json` are required because
     `next.config.ts` imports `src/lib/security/security-headers`.
3. **Release metadata:** `dist/release/release.json` with schema, release ID,
   SHA, short SHA, `source_ref: refs/heads/main`, CI run ID, workflow run ID,
   repository, build timestamp, tool versions, `next_version`,
   `frontend_build_id`, frontend tar SHA-256, backend jar SHA-256, and the
   public build env values.
4. **Artifact verification:** `deployment/scripts/check-artifacts.sh` verifies
   metadata/SHA/build env, frontend `.next/BUILD_ID`, `node_modules/next`
   version, presence of a Linux x64 Next SWC binary, runtime config files, jar
   minimum size, jar SHA-256, readable zip, Java 21 bytecode, Spring Boot 3.4.x,
   `application-prod.yml`, and Flyway migrations.
5. **Bundle:** `bundle/` contains `release.json`, `backend/app.jar`,
   `frontend.tar.gz`, deployment scripts, and `scripts/config/deploy.env`, with
   an internal `SHA256SUMS`; packed as `dist/bundle.tar.gz` with an outer SHA-256.

### 3.2 Remote read-only preflight and migration gate

Before branching to dry-run/live, the workflow opens an SSH connection with:

- `BatchMode=yes`, `StrictHostKeyChecking=yes`,
  `UserKnownHostsFile="$SSH_KNOWN_HOSTS"`, `IdentitiesOnly=yes`,
  `ConnectTimeout=20`, `ServerAliveInterval=15`.

It streams read-only scripts (`bash -s`) to the deploy account:

1. `preflight.sh --dry-run`: verifies Linux, bash ≥ 4, non-root identity equal
   to `heroine-deploy`, required config, directory layout/permissions, required
   commands, narrow passwordless sudo for only the two units, systemd units,
   current symlink, Node ≥ 20.9 (warns if not 22), Java 21, ≥ 5 GiB free disk,
   database connectivity + `flyway_schema_history` presence via the backup role,
   backups writability (permission check only in dry-run), release schema, and a
   soft HTTPS public endpoint check. **No files are written.**
2. `check-migrations.sh --print-applied`: read-only `SELECT` of
   `flyway_schema_history` over SSH.
3. Local artifact migration list from the jar (`check-migrations.sh --print-jar`)
   is compared against the remote applied list in the workflow:
   - Any failed migration row, description mismatch, or applied version absent
     from the artifact → fail before branching to dry-run/live.
   - Any pending version without an allowlist → fail closed.
   - Allowlist not exactly equal to the pending set → fail.
   - The full remote `check-migrations.sh` gate is also run by `deploy.sh` in
     live mode; the workflow gate gives the same read-only fail-closed checks
     for dry runs.

### 3.3 Dry-run path (default)

When `DRY_RUN=true`, the workflow **stops after the read-only gate**: no
`scp`, no remote staging, no backup, no symlink change, no service restart, no
state file write, no migration, no Nginx/DNS change, no secret replacement.
The step summary explicitly states that no production mutation occurred.

The host-side `deploy.sh --dry-run` follows the same rule: its read-only steps
run (preflight, artifact check, migration gate, backup dry-run) and every
write/restart/state operation is printed as `[dry-run]` and skipped. The dry-run
also makes no uploads and creates no lock.

### 3.4 Live path

Only after owner enablement (`PRODUCTION_DEPLOY_ENABLED=true`) and approval of
the `production` environment:

1. Verify `/opt/heroine-ev/releases/<release-id>` does not already exist.
2. Create `/opt/heroine-ev/deploy/incoming/<release-id>` and upload
   `bundle.tar.gz` + `remote-receive.sh`.
3. Run `remote-receive.sh` as `heroine-deploy`:
   - validates release ID, SHA, bundle SHA-256, required members, and inner
     `SHA256SUMS`;
   - validates `release.json` release_id/SHA;
   - extracts into a staging directory, sets group ownership to `heroine-ev`
     with group read/traverse and no world access, makes `.next/cache` the only
     group-writable path;
   - atomically publishes to `/opt/heroine-ev/releases/<release-id>` (never
     overwrites an existing release);
   - installs the release's own scripts/config under
     `/opt/heroine-ev/deploy/scripts/<release-id>`.
4. Run `deploy.sh --release-id <id> --sha <sha>` over SSH, teeing output to
   `/opt/heroine-ev/deploy/logs/deploy-<release-id>.log` on the host and to the
   runner log:
   1. Acquire exclusive deployment lock (`flock`-style `mkdir` lock with stale
      PID handling, released by EXIT trap) so live deploys cannot overlap.
   2. `preflight.sh` (live).
   3. Reject if the release is already active.
   4. `check-artifacts.sh` on the staged release.
   5. `check-migrations.sh` (fails closed on failed rows, drift, description
      mismatch, or unapproved pending migrations; exact `--allow-pending`
      required if pending).
   6. `backup-db.sh`: verified pre-deployment PostgreSQL backup.
   7. `activate.sh`: records previous/current release state and atomically
      swaps `current -> releases/<release-id>`.
   8. Restart **only** `heroine-ev-backend.service` and
      `heroine-ev-frontend.service` via the narrow sudoers rule.
   9. `health-check.sh` with the release jar; on failure → automatic rollback.
   10. Record `last_good_release`, `last_deploy_sha`, `last_deploy_at`; prune
       managed releases per retention; clean the incoming upload directory.
5. Deployment logs and manifest (`deploy-reports/*`) are uploaded as the
   `deploy-logs-<release-id>` artifact with `if: always()` and 90-day retention.
   SSH key/known_hosts and temporary remote scripts are removed in an
   `if: always()` cleanup step.

## 4. Release layout and state

```text
/opt/heroine-ev/
├── current -> releases/<release-id>      # atomically swapped symlink
├── releases/
│   ├── v1.0.0-rc1-a487139/               # legacy, never pruned
│   ├── phase48-18b14a0/                  # legacy, never pruned
│   └── <YYYYMMDDTHHMMSSZ>-<sha12>/
│       ├── backend/app.jar
│       ├── frontend/ (.next, node_modules, public, src, package.json, ...)
│       └── release.json
├── shared/                               # existing runtime env, root-owned 0710
│   ├── backend.env
│   └── frontend.env
├── backups/                              # verified dumps + .sha256, sticky 1770
├── logs/                                 # backend logs
└── deploy/                               # deploy-owned 0700
    ├── config/ ... (per-release config lives under scripts/<id>/config)
    ├── scripts/<release-id>/             # immutable scripts for that release
    ├── incoming/<release-id>/            # temporary upload/extract
    ├── state/                            # current_release, previous_release,
    │                                     # last_good_release, rollback_from, ...
    └── logs/deploy-<release-id>.log
```

- **Release ID validation:** `^[0-9]{8}T[0-9]{6}Z-[0-9a-f]{12}$` for new
  releases; rollback/activation accepts validated legacy directory names too
  (no path separators, no `..`).
- **Atomic activation:** `ln -sfn releases/<id> current.tmp.$$` followed by
  `mv -Tf current.tmp.$$ current` (rename over symlink), then resolve check.
- **Immutable releases:** `remote-receive.sh` refuses to overwrite an existing
  release directory; the active release is never re-deployed or mutated.
- **Release retention:** `prune-releases.sh` considers only valid managed IDs,
  keeps the active release, `previous_release`, `last_good_release`,
  `rollback_from`, and the newest `RELEASE_RETENTION` (default 5) managed
  releases; legacy directories are never considered for deletion. Dry-run
  prints planned removals without deleting.
- **Backup retention:** newest `BACKUP_RETENTION` (default 14) files matching
  `heroine_ev_db_pre_deploy_*.dump`; baseline/other backups are never pruned.

## 5. Host security architecture

| Control | Implementation |
| --- | --- |
| Deploy account | `heroine-deploy` (created by unexecuted `provision-host.sh`): own home, `/bin/bash`, member of `heroine-ev` group, key-only authorized key with OpenSSH `restrict` option |
| Sudo | `/etc/sudoers.d/heroine-deploy` (0440 root:root, validated with `visudo`): NOPASSWD only `start`/`stop`/`restart` of `heroine-ev-backend.service` and `heroine-ev-frontend.service` via `/usr/bin/systemctl` |
| SSH transport | Public-key auth, strict host-key checking against pinned secret known_hosts, `BatchMode`, `IdentitiesOnly`, key in `$RUNNER_TEMP/heroine-ssh` (0700 dir, 0600 files), removed after run; root account refused unless explicit variable |
| Root PM2 removal | Provisioning migrates frontend from root PM2 `heroine_ev` to `heroine-ev-frontend.service` running as `heroine-ev`; backend unit updated to resolve jar through `current` |
| Service isolation | Systemd units run as `heroine-ev` with `NoNewPrivileges=true`, `PrivateTmp=true`, `MemoryMax=768M`; frontend unit adds `ProtectSystem=full`, `ProtectHome=true` |
| Filesystem permissions | App root `root:heroine-deploy` sticky `3775`; releases `root:heroine-ev` sticky `3775`; backups `root:heroine-deploy` sticky `1770`; shared `root:heroine-deploy` `0710` with 0600 env files; deploy dir `heroine-deploy` `0700` |
| Database access | App uses existing `heroine_ev_user`; backup uses dedicated `heroine_ev_backup` with `LOGIN`, `pg_read_all_data`, `CONNECT` only; credentials in `/opt/heroine-ev/deploy/db-backup.env` (0600, deploy-owned), never in source/logs |
| Optional sshd hardening | `--harden-sshd` writes `/etc/ssh/sshd_config.d/60-heroine-ev-hardening.conf` (`PasswordAuthentication no`, `PermitRootLogin prohibit-password`), validates with `sshd -t` and reloads; separate owner decision |
| Logging | Deploy logs on host and in GitHub artifact; no secret values printed; env files inspected by key name only |

## 6. Database safety model

- **Read-only gate:** `check-migrations.sh` reads the jar entry list with
  Node built-ins and queries `flyway_schema_history` with a read-only role. It
  never runs migrations.
- **Fail-closed cases:**
  - failed migration row in history;
  - applied version missing from the artifact (downgrade or wrong database);
  - description mismatch on a shared version (Flyway validation drift);
  - pending migrations without `--allow-pending`;
  - allowlist that does not exactly match the pending set.
- **Approved pending migrations:** `check-migrations.sh --allow-pending <csv>`
  is only passed for a live deploy by the release gate when the owner supplies
  `allow_pending_migrations` on manual dispatch and the exact match passes.
  Flyway then applies them during backend startup; the post-restart health check
  requires the database migration set to equal the release jar exactly, so an
  unapplied/failed migration fails the deployment and triggers rollback.
- **Backup before activation:** `backup-db.sh` runs before any activation or
  restart. It aborts on `pg_dump` failure, file < 4096 bytes, `pg_restore -l`
  failure, zero `TABLE DATA` entries, missing checksum sidecar, or final
  verification failure. The backup is written to a temporary file, verified,
  chmod 600, renamed, and checksummed.
- **No automatic restore or schema rollback:** rollback scripts never call
  `pg_restore` (backup verification only uses `pg_restore -l` listing) and never
  modify the database. An owner/DBA restore from a backup is a manual decision
  outside this pipeline.
- **Schema-ahead rollback protection:** `rollback.sh` compares the target
  release jar's migrations with applied versions. If the database has
  migrations not in the target release, rollback refuses unless the operator
  explicitly passes `--allow-schema-ahead` (auto rollback does so only when
  pending migrations were approved for that deploy), and even then the database
  is not modified.

## 7. Health checks and rollback

`health-check.sh` verifies (with configurable wait/interval; defaults: interval
2s; activation 10s, services 30s, frontend 60s, backend 150s, DB 30s, public
30s):

1. `current` symlink resolves to `releases/<release-id>`.
2. `heroine-ev-backend.service` and `heroine-ev-frontend.service` are active.
3. Frontend `http://127.0.0.1:3003/` returns 200.
4. Frontend response includes `X-Content-Type-Options: nosniff`.
5. Backend `http://127.0.0.1:8083/actuator/health` reports `"status":"UP"`.
6. Backend `http://127.0.0.1:8083/api/v1/vehicles` returns 200.
7. Database migration state matches the release jar exactly (or, only for an
   explicitly approved schema-ahead rollback, database is reachable and Flyway
   history readable).
8. Public `https://heroineev.com/` and `https://heroineev.com/api/v1/vehicles`
   return 200, resolved directly to loopback via `curl --resolve
   heroineev.com:443:127.0.0.1` so health does not depend on external DNS.

**Automatic rollback** (`deploy.sh` → `rollback.sh`): triggered on failed
restart or failed health check. It restores `current` to the recorded previous
release, restarts only the two HEROINE-EV services, runs health checks (with
`--allow-schema-ahead` only when pending migrations were approved for the
failed deploy), records `rollback_from`, `rollback_target`, `last_rollback_at`,
and leaves `last_good_release` at the last known-good release. The database is
never restored or reverted.

**Manual rollback:** `rollback.sh --previous` or `--release-id <id>` (with
`--dry-run` support). It applies the same schema-drift guard and application-
only behavior.

## 8. What remains owner-gated

The pipeline is intentionally inert until all of these are approved and done:

1. Create protected `production` environment (required reviewers; deployment
   branch policy `main`) and set `PRODUCTION_ENVIRONMENT_READY=true`.
2. Add the five VPS secrets; set `PRODUCTION_DEPLOY_ENABLED` only when a live
   deploy is approved.
3. Run reviewed `provision-host.sh` on the VPS (and optionally `--harden-sshd`).
4. Commit/push Phase 50.3 changes and merge via reviewed PR to `main` so
   `workflow_run` can trigger on `main`.
5. Optional: protect `main` with required status checks (separate approval).
