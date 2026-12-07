# HEROINE-EV — Phase H: Production Release Readiness & Approval Gate

**Date:** 2026-12-07  
**Status:** **STOPPED AT MANDATORY OWNER APPROVAL GATE (PHASE H)**  
**Release Candidate:** `main` @ `1dc8a69` + staged/uncommitted Phase 14–19 & Brand Asset/Visual Forensic changes (pending release commit & tag `v1.0.0-rc1` upon owner approval).

---

## 1. Infrastructure Discovery

- **Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV` (branch `main`, no existing git tags, no `.github/workflows/`).
- **Frontend:** Next.js `16.0.0` (App Router, `images: { unoptimized: true }`, security headers in `next.config.ts`). No hosting provider config (`vercel.json`, `netlify.toml`, etc.) in repo.
- **Backend:** Java `21` + Spring Boot `3.4.3` modular monolith (`backend/Dockerfile` present; multi-stage Eclipse Temurin 21 JRE Alpine image exposing `:8080`). No orchestrator/compose/cloud manifest in repo.
- **Database:** PostgreSQL (`17`/`18` locally on `:5432`, DB `HEROINE-EV`), Flyway `V1`–`V9`. No managed cloud PostgreSQL target configured yet.
- **Staging Environment (Phase G):** **None exists.** Safe alternative: run a local/Docker production-profile dry run (`SPRING_PROFILES_ACTIVE=prod` + `next start` with `NEXT_PUBLIC_PROTOTYPE_MODE=false`) or provision a preview/staging environment once the hosting provider is selected.

---

## 2. Release Candidate & Git State (Phase B)

- **Branch:** `main` (tracking `origin/main` at `1dc8a69`).
- **Existing Tags:** None.
- **Uncommitted Changes:** Modified frontend/routes/components/tests + untracked `backend/`, `public/assets/`, `docs/`, `src/app/(admin)/`, `src/lib/api/`, `tests/*.test.mjs`.
- **Note on Untracked Non-Release Files:** `BGR LOGO.png`, `Logo.jpeg`, `Logo.pptx`, `artifacts/` exist in workspace root and should be excluded from the release commit (or moved/gitignored). `*.dump` files are already gitignored.
- **Planned Release Identifier:** `v1.0.0-rc1` (created only after owner approval).

---

## 3. Build & Test Quality Gates (Phase F)

All automated quality gates were re-run against the current workspace:

| Check | Result |
| --- | --- |
| `cd backend && mvn test` | **PASSED** (`24` tests run, `0` failures, `0` errors, `0` skipped; Flyway `V1`–`V9` validated on H2 PostgreSQL mode) |
| `npx next typegen` + `npm run typecheck` | **PASSED** (`0` TypeScript errors) |
| `npm run lint` | **PASSED** (`0` ESLint errors/warnings) |
| `npm run build` | **PASSED** (Next.js `16.4.6` Turbopack production build, `68` routes compiled) |
| `node --test tests/*.test.mjs` | **PASSED** (`11/11` unit & integrity tests) |
| `node tests/e2e_routes.mjs` | **PASSED** (`51/51` routes HTTP 200 + security headers verified) |
| Headless Chrome CDP Visual Audit | **PASSED** (`64/64` route × viewport checks across `360px`–`1920px`, `0` issues) |

---

## 4. Security Audit Findings (Phase D)

- **Dependency Scan (`npm audit`):** `1` low-severity vulnerability (`0` moderate, `0` high, `0` critical).
- **HTTP Security Headers (`next.config.ts`):** `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: on`.
- **Backend Security (`SecurityConfig.java`, `application-prod.yml`):**
  - Stateless session token auth (`SessionAuthFilter`), BCrypt(12), `CsrfHeaderFilter`, `RateLimiterService`, RBAC (`ADMIN`, `DEALER_ADMIN`) on `/api/v1/admin/**`.
  - `application-prod.yml` enforces `cookie-secure: true`, disables `springdoc`/`swagger-ui`, disables Actuator details (`show-details: never`), and hides stacktraces/messages (`server.error.include-*: never`).
- **CRITICAL RELEASE BLOCKER — `ProdEmailService.java`:**
  - Under `@Profile("!dev & !test")` (i.e. `prod`), `ProdEmailService` throws `IllegalStateException("Production email provider is not configured")` for `sendVerificationEmail` and `sendPasswordResetEmail`.
  - **Action Required:** Wire `ProdEmailService` to `JavaMailSender` (using `spring.mail.*` / `app.notifications.email.from`) or an approved transactional email provider before live production traffic.

---

## 5. Database Migration & Backup Assessment (Phase E)

- **Migrations:** `V1` through `V9` (`backend/src/main/resources/db/migration/`).
- **Destructive SQL Check:** Zero `DROP TABLE`, zero `TRUNCATE`, zero `DELETE FROM`. The 5 `DROP` statements in `V4`, `V8`, and `V9` are `ALTER TABLE ... DROP CONSTRAINT` immediately followed by expanded `ADD CONSTRAINT` checks (backward-compatible).
- **Backup Status:** Local dump files (`HEROINE-EV-phase14-1-backup.dump`, `HEROINE-EV-phase15-pre-backup.dump`, `HEROINE-EV-phase16-pre-backup.dump`) exist locally; `pg_dump`/`psql` are not installed in system PATH. A fresh verified backup of the target production PostgreSQL database is mandatory before executing Flyway `V1`–`V9`.

---

## 6. Environment & DNS/SSL Readiness (Phase C)

### Required Production Variables (Redacted)
- **Frontend (Public):**
  - `NEXT_PUBLIC_SITE_URL` (must be `https://<production-domain>`, currently `http://localhost:3000` in `.env.example`)
  - `NEXT_PUBLIC_API_BASE_URL` (must be `https://<api-domain>/api/v1`, currently `http://localhost:8080/api/v1`)
  - `NEXT_PUBLIC_PROTOTYPE_MODE` (must be `false` in production; `.env.example` defaults to `true`)
- **Backend & Database (Private):**
  - `SPRING_PROFILES_ACTIVE=prod`
  - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`
  - `APP_CORS_ALLOWED_ORIGINS` (exact `https://<production-domain>`)
  - `SERVER_PORT` (`8080`)
- **Email / Notifications / Webhooks (Private):**
  - `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `APP_NOTIFICATIONS_EMAIL_FROM`
  - Optional: `APP_NOTIFICATIONS_WHATSAPP_*`, `APP_NOTIFICATIONS_SMS_*`, `APP_NOTIFICATIONS_WEBHOOK_SECRET`
- **Payment Gateway:** None integrated (reservations use non-payment allocation hold `HELD`).
- **DNS & SSL Readiness:** **Not provisioned.** Target domain, DNS records, and TLS certificates await owner specification.

---

## 7. Controlled Deployment Sequence (Pending Approval)

1. Owner specifies hosting targets (Frontend, Backend, Managed PostgreSQL), production domain, and supplies production secrets in the hosting dashboard (never in Git).
2. Fix `ProdEmailService.java` to send verification/password-reset emails via configured SMTP (`JavaMailSender`) and re-run `mvn test`.
3. Commit release candidate on `main` (excluding `BGR LOGO.png`, `Logo.*`, `artifacts/`) and tag `v1.0.0-rc1`.
4. Provision/verify managed PostgreSQL and take a pre-deployment backup.
5. Deploy Spring Boot backend (`backend/Dockerfile`, `SPRING_PROFILES_ACTIVE=prod`); verify Flyway `V1`–`V9` and `/actuator/health`.
6. Deploy Next.js frontend with `NEXT_PUBLIC_PROTOTYPE_MODE=false` and production `https://` URLs.
7. Verify DNS, HTTPS/TLS, CORS, cookies, customer journeys, and monitoring (Phases J–L).

---

## 8. Rollback Procedure & Expected Downtime

- **Frontend Rollback:** Instant atomic rollback to previous deployment in hosting provider (0s downtime).
- **Backend Rollback:** Redeploy previous container image tag (`v1.0.0-rc0` / prior image); Flyway `V1`–`V9` are additive/constraint-expanding and backward-compatible.
- **Database Rollback:** Restore from pre-deployment PostgreSQL snapshot if schema/data recovery is required.
- **Expected Downtime:** `0s` for initial greenfield launch; `<30s` on rolling container restart if single-instance.

---

## 9. Monitoring Plan

- Backend health endpoint: `GET /actuator/health` (details hidden in prod).
- Structured request-ID logging (`[%X{requestId}]`) at `INFO` (`com.heroine.ev`) / `WARN` (`org.springframework.web`).
- Monitor HTTP `5xx` rates, DB connection pool saturation, notification dead-letter queue (`DEAD_LETTER` count in `/admin/notifications`), and reservation expiry scheduler logs.
