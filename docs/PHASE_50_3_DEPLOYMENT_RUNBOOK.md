# Phase 50.3 — Deployment Runbook

**Date:** 21 December 2026
**Audience:** HEROINE-EV owner / release operator
**Status of this runbook:** Prepared for owner use. **None of the production
steps below were executed during Phase 50.3.** Every host-mutating or
production-deploying step requires separate explicit owner approval.

## 0. Hard rules

- Do **not** merge feature branches directly into `main` or deploy from a
  feature branch.
- Do **not** run `provision-host.sh --apply`, enable `PRODUCTION_DEPLOY_ENABLED`,
  or trigger a live deploy without explicit owner approval for that change
  window.
- Do **not** touch OHO TECH, MECT, `heroine_ev_rehearsal_18b14a0`, Nginx site
  configuration, Certbot, DNS, UFW, PostgreSQL server configuration, or
  unrelated backups.
- Never place the SSH private key, database credentials, or env file contents in
  the repository, logs, chat, or command output.
- Never restore the production database as part of an application rollback.
  A database restore is a separate owner/DBA incident decision.
- Never pass `--allow-schema-ahead` or a non-empty `allow_pending_migrations`
  without recorded owner approval.

## 1. One-time enablement overview

| Step | Action | Approval |
| --- | --- | --- |
| 1 | Review and commit Phase 50.3 changes on a branch; open PR and merge to `main` only after review | Explicit owner approval to commit/push and merge |
| 2 | Prepare dedicated deploy key pair; store public key on host and private key only in GitHub `production` environment secrets | Owner |
| 3 | Create protected `production` GitHub Environment (required reviewers; deployment branch policy `main` only) | Owner |
| 4 | Add repository/environment secrets and variable `PRODUCTION_ENVIRONMENT_READY=true` | Owner |
| 5 | Run reviewed `deployment/host/provision-host.sh` on the VPS (dry-run first, then `--apply`) | Separate explicit owner approval |
| 6 | Run dry-run deployment from `main` and inspect logs | Owner |
| 7 | For a live deploy: temporarily set `PRODUCTION_DEPLOY_ENABLED=true`, run manual dispatch (or approve the `workflow_run` deploy), review, then set it back to `false` if continuous deployment is not desired | Explicit owner approval per deploy window |

## 2. Prepare deploy credentials (before host provisioning)

1. Generate a **dedicated** deployment key pair on a trusted workstation, e.g.
   `ssh-keygen -t ed25519 -f heroine-deploy-ci -C "heroine-ev-gha-deploy"`.
   This is separate from personal admin keys. The private key is stored only as
   the GitHub secret `HOSTINGER_VPS_SSH_KEY` and is never committed.
2. Obtain the pinned SSH host key from the VPS over an already-trusted admin
   session (compare the public key fingerprint with `/etc/ssh/ssh_host_*_key.pub`
   on the host). Build the `known_hosts` content, e.g. with
   `ssh-keyscan -p <port> <host>` followed by fingerprint verification. Store it
   as `HOSTINGER_VPS_SSH_KNOWN_HOSTS`.
3. Copy only the **public** key to the VPS for `provision-host.sh
   --deploy-pubkey`. The provisioning script installs it with the OpenSSH
   `restrict` option in `/home/heroine-deploy/.ssh/authorized_keys`.

Expected GitHub configuration:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `HOSTINGER_VPS_HOST` | `200.97.161.128` (or hostname) |
| Secret | `HOSTINGER_VPS_USER` | `heroine-deploy` |
| Secret | `HOSTINGER_VPS_SSH_KEY` | dedicated private key |
| Secret | `HOSTINGER_VPS_SSH_PORT` | SSH port (numeric) |
| Secret | `HOSTINGER_VPS_SSH_KNOWN_HOSTS` | pinned host key entry for the host |
| Variable | `PRODUCTION_ENVIRONMENT_READY` | `true` only after the protected environment exists |
| Variable | `PRODUCTION_DEPLOY_ENABLED` | unset/`false` until a live deploy is approved |
| Variable (optional) | `HEROINE_ALLOW_ROOT_DEPLOY` | leave unset; `true` only for an explicitly approved exception |

## 3. GitHub `production` environment

Create the environment **before** setting `PRODUCTION_ENVIRONMENT_READY=true`
(the release gate fails closed when the variable is not `true`, and the deploy
job is the only job that references the environment):

1. Repository → Settings → Environments → New environment → `production`.
2. Configure **Required reviewers** (owner account) and enable **Prevent
   self-review** if another reviewer is available.
3. Set **Deployment branches and tags** to **Selected branches** → `main` only.
4. Add the five secrets listed above to this environment (recommended) or to
   the repository; environment secrets are only exposed to the approved deploy
   job.
5. Set repository variable `PRODUCTION_ENVIRONMENT_READY=true` only after steps
   1–4 are verified.

Note: once `PRODUCTION_DEPLOY_ENABLED=true`, every successful `HEROINE-EV CI`
run on `main` requests a live deploy through `workflow_run` (still subject to
environment reviewer approval). If you want only one-off deploys, keep the
variable `false` and set it `true` only for the approved window, then restore it
to `false` afterwards.

## 4. Host provisioning (owner-approved change window only)

`deployment/host/provision-host.sh` is **unexecuted** in Phase 50.3. It must be
reviewed and run as root on the VPS during an approved window. It is idempotent
and dry-run by default.

What it changes:

- creates `heroine-deploy` (key-only, member of `heroine-ev` group) and installs
  the restricted authorized key;
- prepares `/opt/heroine-ev` permissions (`releases/` and `backups/` sticky
  group-writable for the deploy account; `deploy/` owned by `heroine-deploy`;
  `shared/` remains protected);
- seeds `/opt/heroine-ev/current -> releases/v1.0.0-rc1-a487139` and keeps
  `/opt/heroine-ev/frontend -> current/frontend`;
- installs `heroine-ev-backend.service` (paths through `current`) and
  `heroine-ev-frontend.service`, enables the frontend unit, and migrates the
  frontend off root PM2 `heroine_ev`;
- installs `/etc/sudoers.d/heroine-deploy` (0440) limited to start/stop/restart
  of the two HEROINE-EV services;
- creates PostgreSQL role `heroine_ev_backup` (`LOGIN`, `pg_read_all_data`,
  `CONNECT` on `heroine_ev_db`) and writes a generated password to
  `/opt/heroine-ev/deploy/db-backup.env` (0600, deploy-owned);
- optionally, with `--harden-sshd`, writes an sshd drop-in disabling password
  authentication and root password login.

Procedure:

1. Copy the reviewed `deployment/` directory and `deployment/config/deploy.env`
   to a root-only staging location on the VPS (or check out the approved commit
   there). Do not copy any private keys into the repository tree.
2. Run the dry-run and review every printed action:
   ```bash
   sudo bash /root/phase503/deployment/host/provision-host.sh \
     --deploy-pubkey /root/heroine-deploy.pub
   ```
3. Expect a brief frontend interruption when `migrate_frontend_to_systemd` runs
   (`pm2 delete heroine_ev`, then start `heroine-ev-frontend.service`). Only
   proceed in an approved maintenance window.
4. Apply:
   ```bash
   sudo bash /root/phase503/deployment/host/provision-host.sh \
     --deploy-pubkey /root/heroine-deploy.pub --apply
   ```
   An interactive confirmation string is required unless `--yes` is passed.
5. Optional sshd hardening (only after confirming every tenant on the shared VPS
   uses key authentication): add `--harden-sshd`; the script validates with
   `sshd -t` before reloading `ssh`.
6. Verify from a separate session that `heroine-deploy` can SSH in with the
   deploy key and run the read-only preflight as itself:
   ```bash
   ssh -i <deploy-key> -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
     -o UserKnownHostsFile=<known_hosts> heroine-deploy@200.97.161.128 \
     'readlink /opt/heroine-ev/current; systemctl is-active heroine-ev-backend.service heroine-ev-frontend.service'
   ```
   The provisioning script's own `verify_host` runs the preflight as
   `heroine-deploy`, checks both units, checks the frontend/backend endpoints on
   loopback, `visudo -cq`, and the sudoers entry.

If host provisioning must be stopped midway, do not improvise destructive
cleanup. Restore the prior backend unit from the host backup or reinstall the
previously reviewed unit, restart `heroine-ev-backend.service`, and re-enable the
old PM2 `heroine_ev` process only with explicit owner approval. The host is not
modified by the deployment workflow itself.

## 5. First dry-run (required before any live deploy)

1. Ensure the approved Phase 50.3 commit is on `main` and `HEROINE-EV CI`
   passed all five mandatory jobs on that commit. `workflow_run` only triggers
   from the default branch.
2. With `PRODUCTION_DEPLOY_ENABLED` unset/false, either let the `workflow_run`
   trigger run or trigger **HEROINE-EV Production Deploy** manually on `main`
   with `dry_run=true`.
3. Confirm:
   - `Release Gate` succeeded and shows the commit, CI run ID, release ID, and
     mode `DRY RUN (read-only)`.
   - The `deploy` job waited for the `production` environment reviewer approval.
   - Remote read-only preflight passed.
   - Migration gate output shows applied/artifact counts and no unexpected
     pending or missing migrations.
   - The log ends with `DRY RUN complete: no files uploaded, no backup created,
     no release activated, no service restarted`.
   - No new `/opt/heroine-ev/releases/<release-id>`, backup file, symlink change,
     or restart occurred on the host.
4. Review the `deploy-logs-<release-id>` artifact and any `deploy-reports/*`
   entries (release manifest, verification logs, bundle checksum).

## 6. Live deployment (explicit owner approval required)

1. Confirm the exact commit SHA on `main` has a successful `HEROINE-EV CI` run
   with all five jobs green.
2. Complete the dry-run for the same SHA and review the migration output.
3. If there are pending Flyway migrations, decide explicitly whether to approve
   them. Approval is exact: pass the pending versions as a comma-separated list
   (for example `14` or `14,15`) in `allow_pending_migrations`. Never approve
   migrations blindly; review the SQL in the commit. With no list, pending
   migrations fail closed before any backup or activation.
4. Set `PRODUCTION_DEPLOY_ENABLED=true` for the approved window.
5. Trigger **HEROINE-EV Production Deploy** manually on `main` with:
   - `dry_run`: `false`
   - `confirm_sha`: the full 40-char commit SHA
   - `allow_pending_migrations`: empty unless approved as above
   or approve the `workflow_run`-triggered live run on `main` from the Actions
   UI (requires environment approval).
6. Approve the `production` environment gate only after verifying the commit,
   mode (`LIVE DEPLOY`), and allowlist in the job summary.
7. Monitor the job. On the host, `deploy.sh` runs:
   preflight → reject active release → artifact verification → migration gate →
   verified pre-deployment backup → atomic activation → restart only the two
   HEROINE-EV services → full health checks → record state and prune managed
   releases.
8. If anything fails before activation (preflight, artifacts, migrations,
   backup), no production change occurs. If restart or health checks fail,
   automatic rollback restores the previous application release and does not
   modify the database.
9. After success, restore `PRODUCTION_DEPLOY_ENABLED=false` if you do not want
   subsequent `main` CI successes to request automatic live deployments.

### Post-deploy verification checklist

- [ ] Job is `success`; artifact `deploy-logs-<release-id>` downloaded/reviewed.
- [ ] Host log exists: `/opt/heroine-ev/deploy/logs/deploy-<release-id>.log`.
- [ ] `readlink -f /opt/heroine-ev/current` shows the expected release directory.
- [ ] `/opt/heroine-ev/deploy/state/current_release` and `last_good_release`
      equal the new release ID.
- [ ] New backup `heroine_ev_db_pre_deploy_*.dump` exists, is non-zero, has a
      `.sha256` sidecar, and is deploy-owned.
- [ ] `systemctl is-active heroine-ev-backend.service heroine-ev-frontend.service`
      reports `active`.
- [ ] `curl -s http://127.0.0.1:8083/actuator/health` shows `"status":"UP"`.
- [ ] Public `https://heroineev.com/` and `/api/v1/vehicles` return 200 with
      security headers.
- [ ] No unrelated backups, legacy releases, or other tenants were changed.

## 7. Rollback

### Automatic

If service restart or post-restart health checks fail, `deploy.sh` invokes
`rollback.sh` for the previous release automatically. Inspect the workflow log
and host log; state files record:
`state/current_release` (restored release), `state/rollback_from` (failed
release), `state/last_good_release` (last known-good release).

### Manual application rollback

Run as `heroine-deploy` on the VPS using the scripts installed with the current
release (or any validated release's script directory):

```bash
bash /opt/heroine-ev/deploy/scripts/<current-release-id>/rollback.sh --previous --dry-run
bash /opt/heroine-ev/deploy/scripts/<current-release-id>/rollback.sh --previous
```

or target a specific validated release:

```bash
bash /opt/heroine-ev/deploy/scripts/<current-release-id>/rollback.sh --release-id <last-good-release-id>
```

The script:

- verifies the target release directory and jar/frontend;
- checks whether the database schema is ahead of the target release and
  **refuses** by default; `--allow-schema-ahead` requires explicit owner approval
  and does not modify the database;
- atomically points `current` at the target;
- restarts only `heroine-ev-backend.service` and `heroine-ev-frontend.service`;
- runs health checks (allowing schema-ahead only when explicitly passed).

### Database restore (not automated)

The pipeline never restores production databases. If an incident requires a
restore, it is a separate owner/DBA decision using a verified
`heroine_ev_db_pre_deploy_*.dump` (validated with `sha256sum -c` and
`pg_restore -l`), with change-control approval. Do not run a restore during an
application rollback.

## 8. Troubleshooting

| Symptom | Likely cause | Action |
| --- | --- | --- |
| Release Gate fails: `PRODUCTION_ENVIRONMENT_READY is not 'true'` | Protected environment not created or variable unset | Complete Section 3, then set the variable |
| Release Gate fails: no successful CI / required job not successful | CI failed or is still running on the SHA | Fix CI on a branch/PR; deploy only a green `main` commit |
| Release Gate fails: branch mismatch | Run from feature branch or UI dispatch on another ref | Run from `main` only |
| Deploy secrets validation fails | Missing/malformed secret, root user without override, known_hosts lacks host, key not PEM/OpenSSH | Fix environment secrets; keep `HOSTINGER_VPS_USER=heroine-deploy` |
| SSH authentication/host key failure | Wrong key/port, unpinned or mismatched known_hosts | Verify key fingerprint and `known_hosts` entry; never disable strict host checking |
| Preflight fails: identity/sudo/units/directories | Host not provisioned or provisioned incorrectly | Run reviewed provisioning or fix the reported host condition |
| Preflight fails: database connectivity | Backup role/credentials missing or wrong | Re-run owner-approved provisioning / verify `db-backup.env` (0600), never print contents |
| Artifact verification fails | Missing SWC binary, build env mismatch, jar metadata mismatch | Fix the build workflow/frontend package; do not bypass checks |
| Migration gate fails: pending migrations | New Flyway migration not applied and no exact allowlist | Review migrations; re-run with exact `allow_pending_migrations` only with explicit owner approval |
| Migration gate fails: missing from artifact / description mismatch / failed row | Wrong DB target, artifact downgrade, edited applied migration, or failed migration | Stop; investigate DB/migration state with DBA; do not modify `flyway_schema_history` manually |
| Backup step fails | `pg_dump` error, disk space, empty dump, verification/checksum failure | Deployment aborts before activation; fix backup cause and re-run |
| Health check fails | Frontend/backend startup failure, wrong symlink, migration not applied, public proxy failure | Automatic rollback runs; inspect host log and service journals; fix release before retry |
| Rollback refuses: schema-ahead | Database has migrations not in target release | Do not force; resolve with a release compatible with the schema or explicit owner approval + `--allow-schema-ahead` |
| Rollback health check fails | Previous release also unhealthy or environment issue | Incident response; inspect logs/DB; database restore is a separate manual decision |

Log locations:

- GitHub Actions job log and `deploy-logs-<release-id>` artifact (90 days).
- Host deploy log: `/opt/heroine-ev/deploy/logs/deploy-<release-id>.log`.
- Backend logs: `/opt/heroine-ev/logs/backend.log` / `backend.err.log`.
- Frontend logs: `journalctl -u heroine-ev-frontend.service`.
- Deploy state: `/opt/heroine-ev/deploy/state/`.
