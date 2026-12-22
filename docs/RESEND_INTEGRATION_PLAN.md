# HEROINE-EV — Resend Integration Plan (Phase 0)

## Scope & Architecture
1. **Phase 1:** Update `.env.example` with redacted Resend placeholders + server-side config validator (`src/lib/email/email-config.ts`).
2. **Phase 2:** Install `resend` SDK and build centralized service layer under `src/lib/email/` (`resend-client.ts`, `email-config.ts`, `email-service.ts`, `email-errors.ts`, `email-types.ts`, `email-validators/index.ts`, `email-templates/`).
3. **Phase 3:** Implement all **20** responsive HEROINE-EV branded HTML + plain-text email templates (`#111111`, `#0E0E0E`, `#FFFFFF`, `#F04491`, `#16A66A`).
4. **Phase 4:** Wire `/api/*` workflows (`test-rides`, `reservations`, `newsletter`, `support`, `service-bookings`, `warranty-claims`, `roadside`, `careers`) + authorized admin/dealer notification boundaries + explicit payment receipt boundary (verified webhook/event required).
5. **Phase 5:** Implement secure Email OTP service (`src/lib/email/otp-service.ts`) + `/api/auth/otp/send` and `/api/auth/otp/verify` with cryptographic RNG, hashed OTPs, attempt limits, cooldown, and explicit persistence/rate-limit boundary.
6. **Phase 6:** Implement `/api/webhooks/resend` with Svix HMAC-SHA256 signature verification, idempotency, and `Queued / Sent / Delivered / Bounced / Complained / Failed` tracking.
7. **Phase 7:** Add Admin Email Observability view in `/admin/notifications` (or dedicated tab/panel) backed by `/api/admin/email-health` with server-side auth check & zero secret/OTP exposure.
8. **Phase 8–12:** Automated unit/integration tests (mocked Resend, 22+ test cases), `typecheck`, `lint`, `build`, `e2e_routes.mjs`, responsive QA, and final handover reports.
