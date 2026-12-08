# HEROINE-EV — Phase L: Isolated Production Rollback Plan

**Scope:** **HEROINE-EV ONLY.**  
**Mandatory Isolation Rule:** Never restart, roll back, or delete OHO TECH (`oho_tech`, `ohotech-backend.service`, `ohotech_db`) or MECT (`mect-*`, `mect_db`, `mect_staging_db`) during a HEROINE-EV recovery.

---

## 1. Frontend Rollback (`heroine_ev` on `127.0.0.1:3003`)

1. Point `/opt/heroine-ev/frontend` symlink back to the previous working release in `/opt/heroine-ev/releases/<prev-timestamp>`.
2. Restart **only** the HEROINE-EV PM2 process: `pm2 reload heroine_ev` (or `pm2 restart heroine_ev`).
3. Verify `curl -I http://127.0.0.1:3003/`.

## 2. Backend Rollback (`heroine-ev-backend.service` on `127.0.0.1:8083`)

1. Point `/opt/heroine-ev/backend/app.jar` back to the previous release JAR in `/opt/heroine-ev/releases/<prev-timestamp>/backend/`.
2. Restart **only** `systemctl restart heroine-ev-backend.service`.
3. Verify `curl http://127.0.0.1:8083/actuator/health`.
4. **Database Rule:** Do NOT blindly reverse Flyway migrations. If schema/data recovery is required, restore **only** `heroine_ev_db` from `/opt/heroine-ev/backups/heroine_ev_db_<timestamp>.dump` using `pg_restore -d heroine_ev_db`.

## 3. Nginx Rollback (`/etc/nginx/sites-available/heroineev.com`)

1. Remove symlink `/etc/nginx/sites-enabled/heroineev.com` (or restore from `/opt/heroine-ev/backups/nginx/`).
2. Run `nginx -t` and `systemctl reload nginx`.
3. Verify `https://ohotechn.com/` and `https://mect.org.in/` remain unaffected.

## 4. DNS Rollback (`heroineev.com`)

1. Revert only the `@` `A` record from `200.97.161.128` back to `2.57.91.91` in Hostinger DNS panel.
2. Preserve `www`, `MX`, `SPF`, `DKIM`, `DMARC`, `autodiscover`, `autoconfig`.
