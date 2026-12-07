# HEROINE-EV — PHASE 14 EXECUTION CHECKLIST

**Target Database:** Existing PostgreSQL database `HEROINE-EV` (do **not** recreate or drop; do **not** commit credentials).  
**Prerequisite:** Formal Phase 13 acceptance + explicit owner authorization.

---

1. **Database Connection:** Verify connectivity to existing PostgreSQL `HEROINE-EV` via `DATABASE_URL` with SSL (`sslmode=require` in prod) and connection pooling (`pg` / Prisma Accelerate / RDS Proxy).
2. **Secure Environment Configuration:** Configure `.env.local` (gitignored) and production secret manager; validate required env vars at startup with Zod.
3. **PostgreSQL Version & Capabilities:** Inspect server version (`SELECT version();`), UUID extension (`pgcrypto` / `gen_random_uuid()`), and `JSONB` indexing support.
4. **Schema Design:** Implement the 14 relational tables defined in `docs/PHASE_14_IMPLEMENTATION_PLAN.md` (`users`, `sessions`, `vehicles_catalog`, `dealers`, `customer_vehicles`, `reservations`, `test_ride_bookings`, `service_bookings`, `warranty_claims`, `roadside_dispatches`, `support_tickets`, `newsletter_subscribers`, `career_applications`, `audit_logs`).
5. **Migration Architecture:** Introspect `HEROINE-EV` first; create forward-only SQL migrations (`prisma migrate dev --create-only` → review → `prisma migrate deploy`).
6. **ORM / Data Access Strategy:** Isolate DB queries in `src/server/repositories/*` using Prisma/Drizzle with strict parameterized queries.
7. **Authentication:** Integrate OAuth 2.0 / OIDC (Auth0 / Cognito / NextAuth v5) replacing prototype `/account/login`.
8. **Sessions:** HTTP-only, `Secure`, `SameSite=Lax` signed/encrypted session cookies with server-side revocation in `sessions`.
9. **Authorization:** Enforce RBAC (`CUSTOMER`, `DEALER_ADMIN`, `SUPPORT`, `ADMIN`) and row-level ownership checks (`user_id === session.userId`).
10. **Account Protection:** Protect `/account/*` and `/api/account/*` via `middleware.ts` + server-component session guards.
11. **API Persistence:** Migrate all 8 `POST /api/*` routes from `prototypeMode: true` to PostgreSQL transactions + `Idempotency-Key` support + minimal confirmation DTOs.
12. **Audit Logging:** Write immutable `audit_logs` records for auth events, VIN provisioning, reservations, warranty claims, and SOS dispatches (with PII redaction).
13. **Rate Limiting:** Enforce Redis/Upstash sliding-window rate limits on all public `POST` endpoints and auth endpoints.
14. **CAPTCHA / Turnstile:** Verify Cloudflare Turnstile tokens server-side on public lead/booking/support/careers forms.
15. **Notifications:** Connect Resend/AWS SES (email) + MSG91/Twilio (SMS/WhatsApp) for OTPs, test-ride passes, reservations, and service updates.
16. **Payment Integration:** Integrate Razorpay/Stripe order creation + HMAC-verified webhook handler with idempotent state transitions (`PENDING_PAYMENT` → `CONFIRMED`).
17. **Testing:** Add integration tests against an ephemeral test PostgreSQL schema, API contract tests, RBAC isolation tests, and Playwright E2E flows.
18. **Rollback:** Maintain backward-compatible additive migrations and deployment rollback (`vercel rollback` / blue-green container tag).
19. **Backup:** Verify automated daily PostgreSQL snapshots + point-in-time recovery (PITR) on `HEROINE-EV` before first migration.
20. **Deployment:** Configure production CSP + HSTS headers, secret rotation policy, and OpenTelemetry/Sentry observability before public cutover.
