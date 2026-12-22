# HEROINE-EV — PHASE 14 IMPLEMENTATION PLAN
## PRODUCTION BACKEND ARCHITECTURE & POSTGRESQL INTEGRATION

**Date:** 2026-12-01  
**Target Database:** Existing PostgreSQL database `HEROINE-EV` (do **not** recreate or drop)  
**Prerequisite:** Phase 13.1 acceptance + explicit owner authorization before writing Phase 14 code or running migrations.

---

## 1. Proposed Architecture

- **Runtime:** Next.js App Router Route Handlers (`src/app/api/*`) + Server Actions / Server Components.
- **Database Access:** Prisma ORM (or Drizzle ORM) with `@prisma/adapter-pg` / `pg` connection pooling (`DATABASE_URL` injected strictly via `.env` / secret manager, never committed).
- **Auth Layer:** OAuth 2.0 / OIDC (Auth0 / AWS Cognito / NextAuth v5) with HTTP-only, `Secure`, `SameSite=Lax` signed session cookies + Next.js `middleware.ts` protecting `/account/*` and `/api/account/*`.
- **Rate Limiting & Bot Protection:** Upstash Redis (or PostgreSQL-backed sliding window) on all public `POST` endpoints + Cloudflare Turnstile verification.
- **Notifications & Payments:** Resend / AWS SES (email), MSG91 / Twilio (SMS/WhatsApp OTP & test-ride pass), Razorpay / Stripe (reservation deposit + webhook reconciliation).

---

## 2. Entity Relationship & Database Schema (PostgreSQL `HEROINE-EV`)

Core relational tables:
- `users` (`id` UUID PK, `email` UNIQUE, `phone` UNIQUE, `full_name`, `role` [`CUSTOMER`, `DEALER_ADMIN`, `SUPPORT`, `ADMIN`], `created_at`, `updated_at`)
- `sessions` (`id`, `user_id` FK → `users.id`, `expires_at`, `token_hash`)
- `vehicles_catalog` (`id` slug PK, `name`, `tagline`, `base_price_inr`, `range_km`, `specs_json`)
- `dealers` (`id` UUID PK, `slug` UNIQUE, `name`, `city`, `address`, `lat`, `lng`, `hours_json`, `is_active`)
- `customer_vehicles` (`id` UUID PK, `user_id` FK, `vin` UNIQUE, `model_id` FK, `colorway_id`, `reg_number`, `verified_at`)
- `reservations` (`id` UUID PK, `reservation_code` UNIQUE, `user_id` FK nullable, `model_id`, `colorway_id`, `city`, `full_name`, `email`, `phone`, `status` [`PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`, `REFUNDED`], `payment_order_id`, `payment_id`, `amount_inr`, `created_at`)
- `test_ride_bookings` (`id` UUID PK, `pass_code` UNIQUE, `dealer_id` FK, `model_id`, `variant`, `experience_mode`, `slot_date`, `slot_time`, `full_name`, `phone`, `email`, `license_hash`, `status`, `created_at`)
- `service_bookings` (`id` UUID PK, `ticket_id` UNIQUE, `user_id` FK nullable, `vin`, `dealer_id` FK, `service_type`, `slot_date`, `slot_time`, `status`, `notes`, `created_at`)
- `warranty_claims` (`id` UUID PK, `claim_id` UNIQUE, `user_id` FK, `vin`, `category`, `odometer_km`, `issue_summary`, `attachment_keys` JSONB, `stage`, `created_at`)
- `roadside_dispatches` (`id` UUID PK, `dispatch_id` UNIQUE, `user_id` FK nullable, `vin_or_reg`, `incident_type`, `location_text`, `lat`, `lng`, `phone`, `is_safe_location`, `status`, `created_at`)
- `support_tickets` (`id` UUID PK, `reference_id` UNIQUE, `topic`, `full_name`, `email`, `message`, `status`, `created_at`)
- `newsletter_subscribers` (`id` UUID PK, `email` UNIQUE, `consent_at`, `unsubscribed_at`, `unsubscribe_token`)
- `career_applications` (`id` UUID PK, `application_id` UNIQUE, `role_id`, `full_name`, `email`, `portfolio_url`, `resume_key`, `note`, `created_at`)
- `audit_logs` (`id` BIGSERIAL PK, `actor_id`, `action`, `entity_type`, `entity_id`, `ip_hash`, `metadata_json`, `created_at`)

---

## 3. Migration Strategy (Safe for Existing `HEROINE-EV` DB)

1. Introspect existing `HEROINE-EV` database first (`prisma db pull` / `pg_dump --schema-only`) to confirm no conflicting tables exist.
2. Generate baseline migration (`prisma migrate dev --create-only`) and review SQL before applying.
3. Never run `migrate reset` or `DROP DATABASE`. Apply forward-only migrations in CI/CD via `prisma migrate deploy`.

---

## 4. API, Security, Error Handling & Logging

- **API Design:** Keep existing Zod schemas (`zod@4.6.7+`), return minimal confirmation DTOs (strip echoed PII), enforce `Idempotency-Key` headers on reservations/payments, and return standardized `{ ok, code, message, requestId }` errors.
- **Security Model:** Strict RBAC (`CUSTOMER` sees only own VINs/bookings/claims via `user_id` ownership checks), signed S3 presigned URLs with MIME/size validation for warranty/resume uploads, CSP + HSTS headers, and parameterized ORM queries (SQLi-safe).
- **Data Retention & Privacy:** Hash driving licence identifiers (`license_hash`) & IP addresses (`ip_hash`); auto-archive/purge expired sessions and unconfirmed leads per DPDP Act (India) retention schedule; support newsletter unsubscribe & account deletion.
- **Logging:** Structured JSON logs (Pino/OpenTelemetry) with automatic PII redaction (`email`, `phone`, `vin`, `token`, `DATABASE_URL`).

---

## 5. Phased Implementation Plan & Complexity

| Sub-Phase | Scope | Complexity |
|---|---|---|
| **14.1 — DB & Migrations** | Introspect `HEROINE-EV`, Prisma schema, seed `vehicles_catalog` & `dealers` | Medium |
| **14.2 — Auth & Portal Guard** | OIDC/OAuth2 + `middleware.ts` + `/account/*` real data queries | High |
| **14.3 — Core Journeys** | Persist test rides, reservations + Razorpay webhook, newsletter, support, careers | High |
| **14.4 — Ownership & Ops** | Service slots, warranty + S3 uploads, roadside dispatch webhook, admin dashboard | High |
| **14.5 — Hardening & Cutover** | Rate limiting, Turnstile, load tests, staging E2E, production deploy | Medium |

## 6. Testing, Rollback & Required External Credentials

- **Testing Strategy:** Ephemeral test PostgreSQL schema in CI; Vitest/Node unit tests for services; Playwright E2E for auth, booking, payment webhook simulation, and RBAC isolation.
- **Rollback Plan:** Forward-only schema design (additive columns/tables); feature flags (`USE_DB_PERSISTENCE`) and blue/green deployment rollback on Vercel/container host.
- **Required External Credentials (via Secret Manager, never committed):**
  - `DATABASE_URL` (PostgreSQL `HEROINE-EV`)
  - `AUTH_SECRET`, `AUTH_ISSUER`, `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET`
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - `RESEND_API_KEY` (or AWS SES) + `TWILIO_*` / `MSG91_API_KEY`
  - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURNSTILE_SECRET_KEY`
  - `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
