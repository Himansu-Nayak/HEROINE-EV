# HEROINE-EV — Application Deployment Report (Gate 5)

**Deployment Date:** 2026-12-07  
**Release Identifier:** `v1.0.0-rc1`  
**Git Commit:** `a4871390ecfba1ba57dd16a7f5c29af4db4820e3` (`main`)  
**Target VPS:** `200.97.161.128` (`srv2000528`, Ubuntu `26.04.1 LTS`)  
**Gate Scope:** Gate 5 application deployment & local integration verification (**DNS cutover & SSL issuance NOT yet executed**).

---

## 1. Deployment Summary

| Layer | Artifact / Process | Binding | Status |
| --- | --- | --- | --- |
| **Backend** | `/opt/heroine-ev/backend/app.jar` (`heroine-ev-backend.service`, user `heroine-ev`) | `127.0.0.1:8083` | `active (running)`, `/actuator/health` → `{"status":"UP"}` |
| **Database** | `heroine_ev_db` (PG 18, owner `heroine_ev_user`, Flyway `V1`–`V9`) | `127.0.0.1:5432` | `9/9` migrations succeeded, `22` tables |
| **Frontend** | `/opt/heroine-ev/frontend` (PM2 `heroine_ev`, Next.js `16.4.6`) | `127.0.0.1:3003` | `online`, `HTTP/1.1 200 OK` |
| **Nginx** | `/etc/nginx/sites-available/heroineev.com` (`heroineev.com`, `www.heroineev.com`) | `:80` (HTTP local Host-header) | `nginx -t` OK, `/` + `/api/v1/` verified |

---

## 2. Shared-Server Health (Regression Verified)

- **OHO TECH:** PM2 `oho_tech` `online` (`24D` uptime), `ohotech-backend.service` `active`, `https://ohotechn.com/` → `200`.
- **MECT:** `mect-frontend`, `mect-backend`, `mect-postgres`, `mect-frontend-staging`, `mect-backend-staging`, `mect-postgres-staging` all `healthy`, `https://mect.org.in/` → `200`.
- **Firewall & Resources:** UFW allows only `22/tcp`, `80/tcp`, `443/tcp`; `11Gi` RAM available; `167G` (`86%`) disk free.

---

## 3. Known Limitations & Blockers Before Public Launch

1. **SMTP / Transactional Email Unconfigured:** `ProdEmailService` safely logs `Transactional email disabled (SMTP unconfigured)` without throwing or logging PII. Supply `SPRING_MAIL_*` + `APP_NOTIFICATIONS_EMAIL_FROM` when ready for live verification/password-reset emails.
2. **Payment Gateway:** Non-payment allocation hold (`HELD`) only; no payment gateway configured (`NOT READY` for online payments).
3. **DNS & SSL Pending Gate 4:** `heroineev.com` `@` A record still points to `2.57.91.91` (Hostinger parking). Ready for owner DNS cutover → `200.97.161.128` + Certbot SSL.

---

## 4. Rollback Procedure

See [HEROINE_EV_PRODUCTION_ROLLBACK_PLAN.md](file:///c:/Users/himan/OneDrive/Desktop/Heroine-Ev/docs/HEROINE_EV_PRODUCTION_ROLLBACK_PLAN.md) — HEROINE-EV-only rollback (`pm2 restart heroine_ev`, `systemctl restart heroine-ev-backend.service`, `rm /etc/nginx/sites-enabled/heroineev.com && systemctl reload nginx`) without touching OHO TECH or MECT.
