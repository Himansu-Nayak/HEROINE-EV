# PHASE 37 — CUSTOMER FORM ACCEPTANCE MATRIX

**Test Harness:** `tests/phase37_fullstack_e2e.mjs` + `tests/e2e_routes.mjs` + `tests/phase36_browser_e2e.mjs`

| Form / Route | Backend Target | Full-Stack Result | PostgreSQL Evidence |
|---|---|---|---|
| `/account/register` | `POST /api/v1/auth/register` | **PASS** | `users` row created & activated |
| `/account/verify-email` | `POST /api/v1/auth/verify-email` | **PASS** | `email_verified = true`, `status = 'ACTIVE'` |
| `/account/login` | `POST /api/v1/auth/login` | **PASS** | `auth_sessions` created, `HttpOnly` cookie set |
| `/account/forgot-password` | `POST /api/v1/auth/forgot-password` | **PASS** | `password_reset_tokens` created, email dispatched |
| `/account/reset-password` | `POST /api/v1/auth/reset-password` | **PASS** | Password updated, sessions revoked, token consumed |
| `/reserve` | `POST /api/v1/reservations` | **PASS** | `reservations` row persisted (`HELD`); duplicate UI conflict `[role="alert"]` verified |
| `/test-ride/book` | `POST /api/v1/test-rides` | **PASS** | `test_ride_bookings` row persisted (`1` row) |
| `/contact/inquiry` | `POST /api/v1/inquiries` | **PASS** | `crm_leads` row persisted (`1` row) |
| `/api/service-bookings`, `/api/support`, `/api/warranty-claims`, `/api/roadside`, `/api/newsletter`, `/api/careers` | Next.js App Router prototype handlers (`prototypeMode: true`) | **PROTOTYPE VERIFIED** | Explicitly marked `prototypeMode: true` on PR #1 branch (validated via `tests/e2e_routes.mjs`); full PostgreSQL persistence for these exists on stacked Phase 26–34 branches |

## Verdict
**PASS** — All Spring Boot-backed forms verified end-to-end with PostgreSQL persistence; Next.js prototype endpoints remain transparently labeled `prototypeMode: true` on PR #1.
