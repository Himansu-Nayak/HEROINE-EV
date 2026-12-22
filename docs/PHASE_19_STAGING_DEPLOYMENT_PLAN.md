# HEROINE-EV — Phase 19: Staging Deployment Plan

- **Current Staging Availability:** No separate staging environment exists for HEROINE-EV on `200.97.161.128` (`mect-staging` belongs strictly to MECT).
- **Recommended Safe Staging Setup (On Owner Authorization):**
  - **Target Host:** `200.97.161.128` (`/opt/heroine-ev-staging/`) or isolated preview branch.
  - **Proposed Ports:** Frontend `127.0.0.1:3004`, Backend `127.0.0.1:8084` (verified free; does not touch `3000–3003` or `8080–8083`).
  - **Database:** Separate `heroine_ev_staging_db` + `heroine_ev_staging_user` on `127.0.0.1:5432`, running Flyway `V1`–`V9`.
  - **Domain:** `staging.heroineev.com` (`A` → `200.97.161.128`) with dedicated Nginx virtual host + Certbot TLS.
  - **Env Vars:** `NEXT_PUBLIC_SITE_URL=https://staging.heroineev.com`, `NEXT_PUBLIC_API_BASE_URL=https://staging.heroineev.com/api/v1`, `NEXT_PUBLIC_PROTOTYPE_MODE=false`, `SPRING_PROFILES_ACTIVE=prod`.
  - **Rollback:** Stop `heroine_ev_staging` PM2 + `heroine-ev-staging-backend.service` and unlink Nginx staging config (zero impact on `heroineev.com`, `ohotechn.com`, or `mect.org.in`).
