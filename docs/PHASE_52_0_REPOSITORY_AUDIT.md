# HEROINE-EV — Phase 52.0 Repository Audit

**Date:** 21 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline HEAD:** `c7e358d`
**Scope:** Odisha-only electric mobility platform (30 districts digital coverage).

## 1. Architecture Summary

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, TypeScript 5.7, self-hosted fonts (`@fontsource/space-grotesk`, `@fontsource/inter`, `@fontsource/jetbrains-mono`, `geist`).
- **Backend:** Spring Boot 3.4.3 on Java 21 (`backend/`), Spring Security stateless session filter (`SessionAuthFilter` + `CsrfHeaderFilter`), JPA/Hibernate, Flyway migrations (`V1`–`V13`).
- **Database:** PostgreSQL (13 Flyway migrations verified in CI). No applied migrations were modified.
- **Email / OTP:** Resend adapter (`src/lib/email/`) + durable PostgreSQL OTP challenge/grant tables (`V10`).
- **CI/CD:** `.github/workflows/heroine-ci.yml` (Phase 50.2, 5 mandatory jobs). Untracked Phase 50.3 deployment assets (`deployment/`, `.github/workflows/heroine-deploy.yml`, `docs/PHASE_50_3_*.md`) preserved untouched.

## 2. Route & Surface Inventory

| Surface | Count / Scope | Key Routes |
| --- | --- | --- |
| Consumer | 38+ pages & layouts | `/`, `/about`, `/about/investors`, `/about/sustainability`, `/academy`, `/accessories`, `/careers`, `/charging`, `/charging/calculator`, `/charging/coverage`, `/charging/locator`, `/compare`, `/compliance`, `/contact/inquiry`, `/dealers`, `/dealers/[slug]`, `/menu`, `/newsroom`, `/ownership`, `/ownership/roadside`, `/ownership/service/book`, `/ownership/service-centres`, `/ownership/support`, `/ownership/warranty`, `/pricing`, `/privacy`, `/reserve`, `/savings-calculator`, `/technology`, `/terms`, `/test-ride`, `/test-ride/book`, `/test-ride/pass`, `/vehicles`, `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban`, `/vehicles/compare`, `/vehicles/configure` |
| Customer Account | 11 pages | `/account`, `/account/bookings`, `/account/documents`, `/account/forgot-password`, `/account/garage`, `/account/login`, `/account/register`, `/account/reset-password`, `/account/service`, `/account/settings`, `/account/verify-email` |
| Admin / Staff | 13 pages | `/admin`, `/admin/dashboard`, `/admin/crm/leads`, `/admin/crm/leads/[id]`, `/admin/dealers`, `/admin/dealers/[id]`, `/admin/notifications`, `/admin/reports`, `/admin/reservations`, `/admin/service`, `/admin/settings`, `/admin/test-rides`, `/dealer` |
| Next.js API Routes | 16 route handlers | `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/test-rides`, `/api/reservations`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/support`, `/api/careers`, `/api/newsletter`, `/api/commerce/pricing`, `/api/commerce/payments/initiate`, `/api/commerce/webhooks/payment`, `/api/webhooks/resend`, `/api/admin/email-health`, `/api/admin/outbox/process` |
| Legacy Outside-Odisha Removed | 1 route + config | Deleted `src/app/(consumer)/dealers/indiranagar/page.tsx`; replaced non-Odisha dealer emails in `src/lib/email/email-config.ts` with Odisha hubs |

## 3. Identified Gaps & Configuration Status

| Area | Status | Notes |
| --- | --- | --- |
| Odisha-only frontend content | PASS (after cleanup) | Zero non-Odisha city refs in `src/` (`indiranagar`, `koramangala`, `bengaluru`, `mumbai`, `delhi`, etc.). |
| Applied Flyway migration `V6` | KNOWN LIMITATION | `V6__create_dealer_and_crm_tables.sql` contains demo Bengaluru/Mumbai/Delhi seeds. Not edited to preserve Flyway checksum integrity. |
| Environment configuration (`.env`) | BLOCKED (local) | Only `.env.example` exists in repo. Live Resend, PostgreSQL, SMS/DLT, and payment gateway credentials are not configured locally. |
| Unified OTP-first session login | PARTIAL | Backend session login uses password + HttpOnly cookie. `/api/auth/otp/verify` issues a single-use grant token for booking/verification workflows rather than a Spring Boot session cookie. |
| Customer booking cancellation | IMPLEMENTED (Phase 52.0) | Added `POST /api/v1/account/test-rides/{passCode}/cancel`, `cancelMyTestRide()`, and Owner Portal cancel confirmation UI. |
| Admin modules | PARTIAL | Live CRM leads, dealers, test rides, reservations, service, notifications, reports/audit, settings exist. Dedicated CRUD UIs for customers, vehicles/inventory, booking calendar, charging stations, user-role mutations, and platform config remain unbuilt. |
| Chrome DevTools browser E2E | BLOCKED (env) | Automated browser subagent could not attach to Chrome (`DevToolsActivePort` ENOENT). |
