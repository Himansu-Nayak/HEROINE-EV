# HEROINE-EV — Phase A: Production Infrastructure Audit

**Audit Date:** 2026-12-07  
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV` (`origin/main`)  
**Current Commit:** `1dc8a69` (`Initial HEROINE-EV project setup`)

---

## 1. Architecture Discovered (Fact-Based Inventory)

| Layer | Technology / Implementation | Evidence in Repository | Production Hosting Status |
| --- | --- | --- | --- |
| **Frontend** | Next.js `16.0.0`, React `19.0.0`, TypeScript `5.7.0`, Tailwind CSS v4 | `package.json`, `next.config.ts`, `src/` | **Not provisioned in repo** (no `vercel.json`, `netlify.toml`, `Dockerfile` for frontend, or CI/CD workflow) |
| **Backend** | Java `21`, Spring Boot `3.4.3` modular monolith | `backend/pom.xml`, `backend/Dockerfile`, `backend/src/` | **Dockerized build ready** (`backend/Dockerfile`), **no live host/orchestrator configured** |
| **Database** | PostgreSQL (`postgresql-x64-17` & `postgresql-x64-18` locally on `:5432`, DB `HEROINE-EV`), Flyway `V1`–`V9` | `backend/src/main/resources/application.yml`, `backend/src/main/resources/db/migration/V1..V9` | **Local PostgreSQL only**; no managed cloud RDS/Neon/Supabase/Render DB URL configured |
| **Domain / DNS / SSL / CDN** | None configured in repo (`NEXT_PUBLIC_SITE_URL=http://localhost:3000`) | `.env.example` | **Not configured / Unknown** |
| **CI/CD** | None (`.github/` directory does not exist) | Workspace listing | **Not configured** |
| **Payments** | Non-payment allocation hold (`HELD`) only | `ReservationService.java`, `src/app/(consumer)/reserve/page.tsx` | **No payment gateway** (no Razorpay/Stripe/PayU integration) |
| **Auth / Transactional Email** | `ProdEmailService` (`@Profile("!dev & !test")`) throws `IllegalStateException("Production email provider is not configured")` | `backend/src/main/java/com/heroine/ev/notification/ProdEmailService.java` | **CRITICAL BLOCKER for `prod` profile** until wired to SMTP/`JavaMailSender` |
| **Notification Outbox (Phase 19)** | `EmailNotificationProvider` (SMTP), `SmsNotificationProvider`, `WhatsAppNotificationProvider` (Meta Graph API), `NotificationWebhookController` (HMAC-SHA256) | `backend/src/main/java/com/heroine/ev/notification/` | Implemented; activates when `spring.mail.*`, SMS, WhatsApp, and webhook secrets are supplied |
| **Object/File Storage** | Static brand assets served directly from Next.js `public/assets/` (`images.unoptimized: true`) | `next.config.ts`, `public/assets/` | Bundled with Next.js frontend |

---

## 2. Installed Local Tooling & CLIs

- **Present:** `git`, `gh` (authenticated as `Himansu-Nayak`), `docker`, `docker-compose` (Docker Desktop daemon currently stopped), `mvn` (`3.9.11`), `java` (`21`), `node`, `npm`.
- **Not installed:** `vercel`, `netlify`, `railway`, `flyctl`, `psql`, `pg_dump`.

---

## 3. Infrastructure Risks & Gaps Blocking Immediate Production Release

1. **No Target Production Hosting / Domain / DNS / SSL Defined:** No deployment target (e.g., Vercel + managed Spring Boot host/VPS + managed PostgreSQL) or production domain has been provisioned or configured in the repository.
2. **Uncommitted Release Candidate:** `git status` shows substantial local work across Phases 14–19 and Phase 1–2 Asset/Visual Audits that has not yet been committed or tagged.
3. **Production Email Blocker (`ProdEmailService.java`):** Running the backend with `SPRING_PROFILES_ACTIVE=prod` will throw `IllegalStateException` whenever verification or password-reset emails are triggered.
4. **Frontend Prototype Mode Default:** `.env.example` sets `NEXT_PUBLIC_PROTOTYPE_MODE=true` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1`; production build must explicitly override these to `false` and the live HTTPS API origin.
