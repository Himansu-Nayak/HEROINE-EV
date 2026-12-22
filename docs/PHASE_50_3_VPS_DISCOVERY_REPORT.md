# Phase 50.3 — VPS Discovery Report

**Date:** 21 December 2026
**Host:** `srv2000528` (`200.97.161.128`, Hostinger KVM 4)
**Database:** `heroine_ev_db` on `127.0.0.1:5432`
**Access used for discovery:** existing root SSH access, **read-only commands only**
**Production mutations during discovery:** **none** (no files written, no services
restarted, no database changes, no Nginx/DNS/secret changes)

This report records the target host state verified immediately before Phase 50.3
design and implementation. Historical deployment documents were checked against
the live host rather than assumed. Sensitive values (`backend.env`,
`frontend.env`, database passwords, private keys) were **not** printed; only key
names, file metadata, and non-secret state were inspected.

## 1. Host, OS, and capacity

| Item | Verified value |
| --- | --- |
| Hostname | `srv2000528` (KVM) |
| IPv4 | `200.97.161.128` |
| OS | Ubuntu 26.04.1 LTS |
| Kernel | Linux `7.0.0-38-generic` x86_64 |
| CPU / RAM | 4 vCPU / ~15 GiB RAM |
| Disk | ~193 GB total, ~169 GB available |
| Firewall | UFW allows only 22, 80, 443 |
| Public DNS | `heroineev.com` / `www.heroineev.com` resolve to `200.97.161.128` |

Older documents listed PostgreSQL `18.6`; the live server reports **PostgreSQL
18.7**, so the older value was treated as historical and not reused.

## 2. Installed runtimes and tools

| Tool | Verified state |
| --- | --- |
| Node.js | `/usr/bin/node` `v20.20.2`, npm `10.8.2` |
| Java | `/usr/bin/java`, OpenJDK `21.0.13.1` |
| Maven | `3.9.12` |
| PostgreSQL | `18.7`, `/usr/bin/psql`, `/usr/bin/pg_dump`, `/usr/bin/pg_restore` |
| Nginx | `1.28.3` |
| Git | `2.53.0` |
| Other present | `bash`, `tar`, `sha256sum`, `curl`, `flock`, `openssl`, `sudo`, `visudo`, `systemctl`, `jar`, `python3` |
| Not present | `unzip`, `jq` |

Design consequences:

- The VPS already has Node 20.20.2, which satisfies Next.js `>=20.9.0` but is
  older than the repository `.nvmrc` major (22). Frontend and backend artifacts
  are therefore **built on GitHub Actions** with Node 22 and Java 21 and shipped
  to the host; the VPS only serves and runs them. Preflight warns on non-22 Node
  and fails below 20.9.
- `unzip` and `jq` are absent, so deployment scripts avoid them. Jar inspection
  uses dependency-free Node built-ins (`deployment/scripts/lib/jar.mjs`), and the
  VPS-side scripts do not require Python.

## 3. Existing `/opt/heroine-ev` layout

| Path | Verified state |
| --- | --- |
| `/opt/heroine-ev` | `root:root` mode `0755` |
| `/opt/heroine-ev/releases` | contains `v1.0.0-rc1-a487139` and `phase48-18b14a0` |
| `/opt/heroine-ev/frontend` | symlink → `releases/v1.0.0-rc1-a487139/frontend` |
| `/opt/heroine-ev/backend` | `root:root` directory `0755` containing `app.jar`; used by the current backend unit |
| `/opt/heroine-ev/shared` | `root:root` mode `0700`; contains `backend.env` (0600, 269 B) and `frontend.env` (0600, 179 B) |
| `/opt/heroine-ev/backups` | `root:root` mode `0700`; existing baseline dumps, including a **0-byte** `heroine_ev_db_pre_release_20261219T053935Z.dump` |
| `/opt/heroine-ev/logs` | `heroine-ev:heroine-ev`, backend logs |
| `/opt/heroine-ev/current` | **absent** |
| `/opt/heroine-ev/deploy` | **absent** |

`frontend.env` key names verified (values not printed): `NODE_ENV`, `PORT`,
`HOSTNAME`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL`,
`NEXT_PUBLIC_PROTOTYPE_MODE`. There is no HSTS key in the runtime env file;
security headers are produced by the application (`next.config.ts` /
`src/lib/security/security-headers.ts`).

The existing 0-byte backup demonstrates why the new pipeline must verify that
every pre-deployment dump is non-zero and readable by `pg_restore` before any
activation. Legacy release directories and pre-existing backups must be
preserved.

## 4. Running processes and systemd units

| Component | Verified state |
| --- | --- |
| Backend | `heroine-ev-backend.service` active, runs as `heroine-ev`, port `8083`, logs `/opt/heroine-ev/logs/backend*.log` |
| Backend unit | matches the prepared unit except old `WorkingDirectory=/opt/heroine-ev/backend` and jar `/opt/heroine-ev/backend/app.jar` (new unit resolves through `/opt/heroine-ev/current/...`) |
| Frontend (current) | root-owned PM2 process `heroine_ev` (PM2 `7.0.4`) running old frontend on `127.0.0.1:3003`, cwd `releases/v1.0.0-rc1-a487139/frontend` |
| Frontend (target) | `heroine-ev-frontend.service` **does not exist yet** |

The backend unit retains `Requires=postgresql.service`; PostgreSQL units verified:
`postgresql.service` active (exited) and `postgresql@18-main.service` active
(running).

## 5. Accounts, SSH, and sudo

| Item | Verified state |
| --- | --- |
| `heroine-ev` | exists, UID `997`, GID `981`, shell `/usr/sbin/nologin`, no sudo, no `authorized_keys` |
| `heroine-deploy` | **does not exist yet** |
| SSH | root SSH works; sshd currently permits root login and password authentication |
| Nginx site | `heroineev.com`, Let's Encrypt certificate valid to 2027-03-07 |
| Public endpoints | `https://heroineev.com/` → 200; `https://heroineev.com/api/v1/vehicles` → 200 |
| Local endpoints | `/api/v1/vehicles` → 200; `X-Content-Type-Options: nosniff` present locally and publicly |

The host is therefore **not yet ready** for least-privilege automated deployment;
the pipeline preflight is designed to fail closed until owner-approved host
provisioning has been applied.

## 6. Database state

| Item | Verified state |
| --- | --- |
| Server | PostgreSQL 18.7, loopback on `127.0.0.1:5432` |
| Database | `heroine_ev_db`, ~10 MB, 47 tables |
| Owner / application role | `heroine_ev_user` (non-superuser, can login) |
| Flyway history | V1–V13 present, all `success=t`; descriptions match repository migrations normalized (`_` → space, lowercase) |
| Pending migrations at inspection HEAD | none |
| Row-level security | 0 tables with RLS enabled |
| `pg_hba.conf` | host `127.0.0.1`/`::1` use `scram-sha-256` |
| `heroine_ev_backup` | **does not exist yet** |
| Rehearsal database | `heroine_ev_rehearsal_18b14a0` exists and **must not be touched** |

No backup, migration, restore, role change, or database write was performed
during discovery.

## 7. Gaps and required changes (owner approval required)

1. Create dedicated key-only deploy account `heroine-deploy` with a narrow
   sudoers rule covering only start/stop/restart of `heroine-ev-backend.service`
   and `heroine-ev-frontend.service`.
2. Make `/opt/heroine-ev` layout deployable: `releases/` and `backups/` writable
   by the deploy account (sticky bits protect root-owned legacy releases and
   baseline backups), `deploy/` owned by the deploy account, and a `current`
   symlink seeded to the existing rc1 release.
3. Install `heroine-ev-frontend.service` and migrate the frontend from root PM2
   `heroine_ev` to the systemd service; update the backend unit paths to resolve
   through `current`.
4. Create read-only PostgreSQL backup role `heroine_ev_backup`
   (`pg_read_all_data` + `CONNECT`) and write its generated credentials to
   `/opt/heroine-ev/deploy/db-backup.env` (0600, deploy-owned).
5. Optionally harden sshd (`PasswordAuthentication no`,
   `PermitRootLogin prohibit-password`) only after confirming all tenants use
   key authentication.

These changes are implemented as an unexecuted, dry-run-default provisioning
script in `deployment/host/provision-host.sh` and have **not** been applied.
