# HEROINE-EV — Phase 26: Forensic Baseline

**Starting Branch:** `feat/heroine-customer-journey-readiness`  
**Starting Commit:** `84b9666ea03cad8317e1dc4dd6071ee9716c4b3b`  
**Phase 26 Branch:** `feat/heroine-transaction-integrity-reliability`  
**Release Freeze:** **ACTIVE** (No push, no merge to `main`, no deploy, no live payment/SMS/email)

## Baseline Inspection Summary
- Inspected all Flyway migrations (`V1`–`V12`), `src/lib/email/pg-pool.ts`, `src/lib/email/otp-service.ts`, `src/lib/email/email-store.ts`, `src/app/api/reservations/route.ts`, `src/app/api/test-rides/route.ts`, `src/app/api/service-bookings/route.ts`, and `src/app/api/commerce/webhooks/payment/route.ts`.
- Identified process-local `Map`/`Set` state in `/api/reservations` (`activeHolds`, `idempotencyResponses`), `/api/test-rides` (`activeTestRides`), and stateless/replayable OTP verification tokens in `otp-service.ts`.
- Verified local PostgreSQL 17 (`HEROINE-EV_TEST`) and Maven 3.9.11 + Java 21.0.11 baseline (`mvn test` passing).
