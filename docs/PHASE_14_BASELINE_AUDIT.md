# HEROINE-EV — PHASE 14 BASELINE AUDIT

**Date:** 2026-12-01  
**Workspace:** `c:\Users\himan\OneDrive\Desktop\Heroine-Ev`  
**Branch:** `main`

---

## 1. Existing Project & Toolchain Baseline

| Component | Observed State |
|---|---|
| **Frontend** | Next.js `16.4.6` (App Router, Turbopack), React `19.0.0`, TypeScript `5.7.0`, Tailwind CSS v4, Zod `^4.6.7` |
| **Frontend Build / Tests** | `54` routes compiled; `typecheck` (0 errors), `lint` (0 errors), `integrity.test.mjs` (3/3), `e2e_routes.mjs` (41/41 HTTP 200), `npm audit` (0 vulns) |
| **Backend** | None yet (`backend/` does not exist) — Java `21.0.11` LTS & Apache Maven `3.9.11` verified installed |
| **PostgreSQL** | `postgresql-x64-17` and `postgresql-x64-18` Windows services running (`5432` listening); `DB_USERNAME`/`DB_PASSWORD`/`DATABASE_URL` not set in environment |
| **Docker** | CLI `29.6.1` installed; Docker Desktop daemon not running |

## 2. Existing Prototype APIs & Client Features (To Preserve)

- **8 Prototype Next.js Route Handlers (`src/app/api/*/route.ts`):** `/api/newsletter`, `/api/test-rides`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/support`, `/api/careers`, `/api/reservations` — all return `prototypeMode: true`.
- **Frontend UI & Stitch Design:** 41 pages across `(consumer)` and `(dashboard)` route groups, 63 local images in `public/images/`, self-hosted fonts (`geist`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`). All preserved untouched.

## 3. Existing Git State (Preserved)

- Modified in Phase 13.1/13.2: `package.json`, `package-lock.json`, `src/app/(dashboard)/account/garage/page.tsx`, `src/app/globals.css`, `src/components/layout/ConsumerHeader.tsx`, `src/lib/validation.ts`, `tests/e2e_routes.mjs`.
- Untracked: `docs/` (Phase 13/13.1/13.2 reports) and `artifacts/phase-13.1/screenshots/`.

## 4. Phase 14 Risks & Mitigations

1. **PostgreSQL Credentials Unavailable in Env:** Cannot connect to `HEROINE-EV` without guessing passwords → use `backend/.env.example`, environment-variable binding, and H2 PostgreSQL-mode integration tests in `mvn test`, documenting live `HEROINE-EV` connection/migration as pending credentials.
2. **Docker Daemon Offline:** Testcontainers cannot spin up ephemeral Postgres → use H2 (`MODE=PostgreSQL`) for automated Flyway + JPA + MVC tests in `mvn test`.
