# HEROINE-EV — Final Production Release Report

**Date:** 2026-12-22 11:18 IST (05:48 UTC)
**Repository:** `Himansu-Nayak/HEROINE-EV` (`https://github.com/Himansu-Nayak/HEROINE-EV.git`)
**Target Production Domains:** `https://heroineev.com`, `https://www.heroineev.com`

**Final Status:** `B. RELEASE READY — OWNER ACTION REQUIRED` (`PRODUCTION DEPLOYMENT BLOCKED — OWNER ACTION REQUIRED`)

---

## 1. Release Readiness Summary

- **PR #4:** [#4 — `release: HEROINE-EV Odisha platform and production hardening`](https://github.com/Himansu-Nayak/HEROINE-EV/pull/4) (`OPEN`, `MERGEABLE`, `CLEAN`, 65 commits ahead of `origin/main` `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`).
- **Latest Feature Head SHA:** `ca9fea86ae473eca906d55e666848078a71cf8df` (`ca9fea8`).
- **GitHub Actions CI (Run `50983905502` on `ca9fea8`):** **5/5 mandatory jobs `SUCCESS`**:
  - `Security & Supply-Chain Hygiene` (`157398242342`): `SUCCESS` (16s)
  - `PostgreSQL 17 Migration & Integration` (`157398242699`): `SUCCESS` (1m0s)
  - `Frontend CI` (`157398242746`): `SUCCESS` (1m2s)
  - `Backend CI (Java 21)` (`157398242788`): `SUCCESS` (1m11s)
  - `CI Acceptance Gate` (`157398884604`): `SUCCESS` (3s)
- **PR #4 Review Threads:** **16 of 17** resolved with verified fixes; **1** (`5007742632`, guest booking vs mandatory OTP on `/reserve` and `/test-ride/book`) remains open for owner product decision.
- **Formal PR Approval:** `reviewDecision: ""` (0 `APPROVED` reviews; 18 `COMMENTED` submissions).

---

## 2. Odisha-Wide Content & Live Website Audit

- **Codebase (`src/` & `backend/src/main/`):**
  - `src/` contains **0** references to `Bangalore`, `Bengaluru`, or `Indiranagar`.
  - `backend/src/main/` contains only the historical applied Flyway migration `V6__create_dealer_and_crm_tables.sql` (untouched per `V1`–`V13` protection rule).
  - Central network truth (`src/data/odisha-network.ts`) and Odisha-wide positioning (`ODISHA. POWERED BY ELECTRIC.`) are preserved without fabricated dealerships, charging stations, or inventory claims.
- **Live Website (`https://heroineev.com`) at 11:10 IST:**
  - Currently still serving the pre-Odisha release (`"HEROINE-EV | Elegance in Motion"`, `"NATIONWIDE SUPERGRID EXPANSION TO 48 HUBS"`, `"1,240 Swaps Completed Today"`).
  - `https://www.heroineev.com` returns `HTTP/1.1 301 Moved Permanently` -> `Location: https://heroineev.com/` on `nginx/1.28.3 (Ubuntu)`.

---

## 3. Verification Evidence (`ca9fea8` & `e032573`)

### Playwright Chromium Browser & Per-Request CSP Verification (Production `next start`)
- `Per-request CSP nonce verified: { n1Length: 48, distinct: true }` (`script-src` uses `'nonce-...' 'strict-dynamic'` with **no** `'unsafe-inline'`).
- Visited `/`, `/vehicles`, `/charging`, `/dealers`, `/reserve`, `/test-ride/book`, `/account/login` across Desktop (`1440x900`) and Mobile (`390x844`): **all 7 routes HTTP 200, 0 `pageErrors`, 0 CSP console errors, 0 `Bangalore`/`Bengaluru` references, `Odisha` positioning verified on `/`**.
- Safe non-sensitive release fingerprint added at `GET /api/release` (`src/app/api/release/route.ts`), reading `/opt/heroine-ev/current/release.json` (`sha`, `short_sha`, `release_id`) when deployed.

### Security & Concurrency Hardening
- **Client IP & Proxy Trust:** Per-client-IP rate limiting in `src/lib/api/backend-proxy.ts` via `deriveClientIp(request.headers)`.
- **Bounded Rate Limiter:** `RateLimiterService.java` uses O(1) amortized bounded eviction (`MAX_BUCKETS = 10,000`) with post-insert `evictLock` check and an 8-thread × 2,000-key concurrent stress test in `Round2RemediationTest.java`.
- **OTP & Outbox Concurrency:** Purpose allowlist + purpose-independent cooldown (`otp-service.ts`), `OTP_LOGIN` prior-token invalidation + per-email verify limit (`AuthService.java`), `PESSIMISTIC_WRITE` booking status locking (`ReservationRepository`, `TestRideRepository`), lease-fenced outbox updates (`outbox-service.ts`), non-enumerating registration (`201` on existing email), and active `VehicleVariant` colorway validation.
- **Note on Local Windows Paging File:** Local `mvn test` and `typecheck`/`lint` hit Windows host paging-file exhaustion (`errno=1455` / `EXIT=134`) during the final run; all 5 mandatory CI jobs (including `Frontend CI`, `Backend CI (Java 21)`, and `PostgreSQL 17 Migration & Integration`) passed cleanly on `ca9fea8` in GitHub Actions run `50983905502`.

---

## 4. Exact Owner-Controlled Blockers Remaining

1. **Product Decision & PR #4 Approval/Merge:**
   - Decide on open thread `5007742632` (retain guest booking vs require UI OTP on `/reserve` and `/test-ride/book`).
   - Submit formal `APPROVED` review and merge [PR #4](https://github.com/Himansu-Nayak/HEROINE-EV/pull/4) (`ca9fea8`) into `main`.
2. **GitHub Protected `production` Environment & Secrets (`total_count: 0` currently):**
   - Create protected environment `production` (required reviewer + `main` branch policy).
   - Configure secrets: `HOSTINGER_VPS_HOST`, `HOSTINGER_VPS_USER`, `HOSTINGER_VPS_SSH_KEY`, `HOSTINGER_VPS_SSH_PORT`, `HOSTINGER_VPS_SSH_KNOWN_HOSTS`.
   - Set repository variable `PRODUCTION_ENVIRONMENT_READY=true` (keep `PRODUCTION_DEPLOY_ENABLED=false` for dry-run).
3. **VPS Host Provisioning (`srv2000528` / `200.97.161.128`):**
   - Run `deployment/host/provision-host.sh` (dry-run then `--apply` with `--deploy-pubkey`) as root during an approved change window to create `heroine-deploy`, `heroine-ev-frontend.service`, `/opt/heroine-ev/current`, `/opt/heroine-ev/deploy`, and PostgreSQL role `heroine_ev_backup`.
4. **Dry-Run, Live Dispatch, and Post-Deploy Verification:**
   - Run `HEROINE-EV Production Deploy` in `dry_run=true` mode on `main`.
   - Set `PRODUCTION_DEPLOY_ENABLED=true` and run `workflow_dispatch` with `confirm_sha=<main_merge_sha>`.
   - Verify `https://heroineev.com/api/release` returns the exact `main` merge SHA and `https://heroineev.com` renders the Odisha-wide release.
