# HEROINE-EV — Shared VPS Regression Report (Gate 6.10)

**Date / Time:** 2026-12-07T15:37 UTC  
**Host:** `srv2000528` (`200.97.161.128`)

| Application | Component | Pre-Cutover | Post-Cutover | Status |
| --- | --- | --- | --- | --- |
| **OHO TECH** | PM2 `oho_tech` | `online` (PID `416801`) | `online` (PID `416801`, unchanged) | **Passed** |
| **OHO TECH** | `ohotech-backend.service` | `active` | `active` | **Passed** |
| **OHO TECH** | `https://ohotechn.com/` | `HTTP 200` | `HTTP 200` | **Passed** |
| **MECT (Prod)** | `mect-frontend`, `mect-backend`, `mect-postgres` | `healthy` | `healthy` | **Passed** |
| **MECT (Prod)** | `https://mect.org.in/` | `HTTP 200` | `HTTP 200` | **Passed** |
| **MECT (Staging)** | `mect-frontend-staging`, `mect-backend-staging`, `mect-postgres-staging` | `healthy` | `healthy` | **Passed** |
| **HEROINE-EV** | `heroine_ev` (`127.0.0.1:3003`), `heroine-ev-backend.service` (`127.0.0.1:8083`), `heroine_ev_db` | `healthy` | `healthy`, `https://heroineev.com/` → `200` | **Passed** |

- **System Capacity Post-Launch:** `4.0Gi` RAM used / `11Gi` available; `26G` disk used / `167G` (`86%`) free. Zero port conflicts or service restarts.
