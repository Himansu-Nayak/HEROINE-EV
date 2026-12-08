# HEROINE-EV — Phase A: Shared VPS Forensic Discovery

**Discovery Date:** 2026-12-07  
**Target Server:** `200.97.161.128` (`srv2000528`)  
**SSH Access Verified:** `root@200.97.161.128` via `~/.ssh/id_ed25519` (`ohotech@200.97.161.128` rejected publickey/password in BatchMode)  
**Discovery Mode:** Strictly read-only; zero services restarted or modified.

---

## 1. Host & System Resources

| Metric | Observed Value |
| --- | --- |
| Hostname | `srv2000528` (KVM) |
| OS / Kernel | `Ubuntu 26.04.1 LTS` / `Linux 7.0.0-38-generic x86_64` |
| Uptime / Load | `52 days, 2:54`, load average `0.20, 0.09, 0.02` |
| Memory | `15Gi` total, `3.4Gi` used, `12Gi` available (`0B` swap) |
| Disk (`/`) | `193G` total (`26G` used, `168G` available, `14%` used) |
| Runtime Versions | Node `v20.20.2`, npm `10.8.2`, PM2 `7.0.4`, OpenJDK `21.0.13.1` |
| UFW Firewall | Active (`deny` incoming default): `22/tcp`, `80/tcp`, `443/tcp` ALLOW IN |

---

## 2. Live Port & Service Inventory (Verified via `ss -tlnp`, `pm2`, `docker ps`, `systemctl`)

| Application | Layer | Runtime / Manager | Bound Address & Port | Status |
| --- | --- | --- | --- | --- |
| **OHO TECH (Prod)** | Frontend | PM2 (`oho_tech`, user `root`) | `*:3000` | `online` (24D uptime) |
| **OHO TECH (Prod)** | Backend | systemd `ohotech-backend.service` | `[::ffff:127.0.0.1]:8080` | `active (running)` |
| **MECT (Prod)** | Frontend | Docker `mect-frontend` | `127.0.0.1:3001->3000/tcp` | `Up 19 hours (healthy)` |
| **MECT (Prod)** | Backend | Docker `mect-backend` | `127.0.0.1:8081->8080/tcp` | `Up 19 hours (healthy)` |
| **MECT (Prod)** | Database | Docker `mect-postgres` | `127.0.0.1:5433->5432/tcp` | `Up 2 weeks (healthy)` |
| **MECT (Staging)** | Frontend | Docker `mect-frontend-staging` | `127.0.0.1:3002->3000/tcp` | `Up 10 days (healthy)` |
| **MECT (Staging)** | Backend | Docker `mect-backend-staging` | `127.0.0.1:8082->8080/tcp` | `Up 10 days (healthy)` |
| **MECT (Staging)** | Database | Docker `mect-postgres-staging` | `5432/tcp` (internal) | `Up 10 days (healthy)` |
| **PostgreSQL Host** | RDBMS | `postgresql.service` (PG 18) | `127.0.0.1:5432`, `[::1]:5432` | `active (exited)` |
| **Nginx** | Reverse Proxy | `nginx` | `0.0.0.0:80,443`, `[::]:80,443` | `active`, `nginx -t` OK |

> **Critical Port Conflict Finding:** Candidate ports `3002` and `8082` are **already occupied** by `mect-frontend-staging` and `mect-backend-staging`.  
> **Allocated Free Ports for HEROINE-EV:** **`127.0.0.1:3003`** (Frontend) and **`127.0.0.1:8083`** (Backend).

---

## 3. Existing Nginx, SSL & PostgreSQL State

- **Nginx `sites-enabled`:** `api.ohotechn.com`, `mect.org.in`, `ohotechn.com`, `staging.mect.org.in`, `staging.mect.org.in.conf`.
- **Existing Certbot Certificates:** `api.ohotechn.com`, `ohotechn.com-0001` (`ohotechn.com`, `www.ohotechn.com`), `ohotechn.com`. (No certificate exists for `heroineev.com` yet.)
- **Host PostgreSQL Databases:** `ohotech_db`, `mect_db`, `mect_staging_db`, `postgres`, `template0`, `template1`.
- **Directory Layout (`/opt/`):** `/opt/oho-tech/`, `/opt/mect/`, `/opt/mect-staging/`.

---

## 4. Current `heroineev.com` DNS & Origin Investigation

- `Resolve-DnsName heroineev.com -Type A` → `2.57.91.91`.
- `curl -sL https://heroineev.com` → `HTTP/1.1 200 OK`, `Server: hcdn`, `<title>Parked Domain name on Hostinger DNS system</title>`.
- **Conclusion:** `2.57.91.91` is a Hostinger DNS parking page with no live HEROINE-EV website. Moving `@` A record to `200.97.161.128` after VPS + Nginx readiness will not disrupt any live site.
