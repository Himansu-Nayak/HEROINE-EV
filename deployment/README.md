# HEROINE-EV Deployment Assets (Phase 50.3)

This directory contains the production deployment implementation for HEROINE-EV:
the GitHub Actions deployment workflow, host-side deployment scripts, release
verification/rollback tooling, and the one-time (unexecuted) host provisioning
assets.

> **Status:** Implementation and local simulation only. No production deployment,
> host modification, service restart, database migration/restore, Nginx/DNS
> change, or secret replacement was performed. Host provisioning and live
> deployments are owner-approval gates.

## Contents

| Path | Purpose |
| --- | --- |
| `../.github/workflows/heroine-deploy.yml` | Production deploy workflow (release gate, build, artifact verification, read-only dry-run, gated live deploy) |
| `config/deploy.env` | Non-secret deployment configuration sourced by all scripts |
| `scripts/lib/common.sh` | Shared logging, config loading, dry-run helpers, release validation, JSON helpers, locking |
| `scripts/lib/jar.mjs` | Dependency-free Spring Boot jar inspection using Node.js built-ins only |
| `scripts/preflight.sh` | Read-only host/identity/sudo/runtime/disk/DB preflight |
| `scripts/check-artifacts.sh` | Release directory verification (release metadata, frontend build, Java 21 jar) |
| `scripts/check-migrations.sh` | Flyway migration safety gate (read-only; fails closed) |
| `scripts/backup-db.sh` | Verified pre-deployment PostgreSQL backup with retention |
| `scripts/activate.sh` | Atomic `current` symlink switch and state recording |
| `scripts/health-check.sh` | Activation/systemd/frontend/backend/database/public checks |
| `scripts/rollback.sh` | Application-only rollback (never touches the database) |
| `scripts/prune-releases.sh` | Retention for managed releases only (legacy releases preserved) |
| `scripts/deploy.sh` | Deployment orchestrator (preflight → verify → migrations → backup → activate → restart → health → state/prune) |
| `scripts/remote-receive.sh` | Host-side bundle verifier/stager run as the deploy account |
| `host/provision-host.sh` | Owner-approved one-time host preparation; **dry-run by default, not executed** |
| `host/backup-role.sql` | Least-privilege PostgreSQL backup role grants used by the provisioning script |
| `host/heroine-ev-backend.service` | Backend systemd unit (resolves jar through `current`) |
| `host/heroine-ev-frontend.service` | Frontend systemd unit replacing root PM2 `heroine_ev` |
| `host/heroine-deploy.sudoers` | Narrow sudoers rule for the two HEROINE-EV services only |

## Safety model

- Feature branches can never deploy. The workflow is restricted to `main`,
  requires a successful `HEROINE-EV CI` run with all five mandatory jobs green,
  and uses the protected `production` GitHub Environment.
- The deployment account (`heroine-deploy`) is non-root, key-only, and has
  passwordless sudo only for start/stop/restart of `heroine-ev-backend.service`
  and `heroine-ev-frontend.service`.
- SSH uses strict host-key verification with a pinned `known_hosts` secret, key
  material is written to `$RUNNER_TEMP` with mode `0600`, and is removed after
  use.
- The default mode is a read-only dry run: no uploads, backups, activation,
  restarts, or state writes on the host.
- A live deploy requires `PRODUCTION_DEPLOY_ENABLED=true`, explicit `confirm_sha`,
  a verified non-zero pre-deployment PostgreSQL backup, and a passing Flyway
  migration gate. Pending migrations fail closed unless an exact allowlist is
  explicitly supplied.
- Automatic rollback restores the previous application release only. It never
  restores or mutates the production database.

## Standalone script usage

Scripts run as the `heroine-deploy` account on the VPS, using the configuration
bundled at `deployment/config/deploy.env`:

```bash
# Read-only checks (safe in any mode)
bash scripts/preflight.sh --dry-run
bash scripts/check-artifacts.sh --dir /opt/heroine-ev/releases/<release-id> \
  --expected-release-id <release-id> --expected-sha <40-hex-sha>
bash scripts/check-migrations.sh --jar /opt/heroine-ev/releases/<release-id>/backend/app.jar
bash scripts/health-check.sh --release-id <release-id>
bash scripts/prune-releases.sh --dry-run

# Dry-run deployment plan (no host writes)
bash scripts/deploy.sh --release-id <release-id> --sha <40-hex-sha> --dry-run

# Manual application rollback (database is NOT rolled back)
bash scripts/rollback.sh --previous --dry-run
bash scripts/rollback.sh --previous
```

`deploy.sh` requires the host to already be prepared by `provision-host.sh`
(`heroine-deploy` account, narrow sudoers, systemd frontend unit, current
symlink, backup credentials); preflight fails closed otherwise.

## One-time host provisioning (owner approval required)

`host/provision-host.sh` is intentionally **not executed by the workflow** and
must be reviewed and run by the owner during an approved change window. It
defaults to dry-run and only applies changes with `--apply` (plus an interactive
confirmation unless `--yes` is supplied):

```bash
# Review only — prints actions, changes nothing
sudo bash deployment/host/provision-host.sh --deploy-pubkey /path/to/deploy_key.pub

# Apply after review and explicit owner approval
sudo bash deployment/host/provision-host.sh --deploy-pubkey /path/to/deploy_key.pub --apply
```

Optional sshd hardening (`PasswordAuthentication no`,
`PermitRootLogin prohibit-password`) is separate (`--harden-sshd`) and should
only be enabled after confirming every tenant on the shared VPS uses key auth.

## Documentation

- `docs/PHASE_50_3_VPS_DISCOVERY_REPORT.md` — verified read-only host discovery
- `docs/PHASE_50_3_CICD_ARCHITECTURE.md` — pipeline, security, and rollback design
- `docs/PHASE_50_3_DEPLOYMENT_RUNBOOK.md` — owner enablement and operations runbook
- `docs/PHASE_50_3_IMPLEMENTATION_REPORT.md` — implementation summary
- `docs/PHASE_50_3_QA_REPORT.md` — executed verification evidence and limitations
