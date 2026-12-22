# HEROINE-EV — Phase 52.0 Known Limitations & Blockers

**Date:** 21 December 2026

## 1. Environment & External Integration Blockers

| Blocker | Status | Impact |
| --- | --- | --- |
| Missing `.env` / live credentials | BLOCKED | Only `.env.example` exists. Real Resend email delivery, live PostgreSQL, SMS/DLT, and payment gateway integrations cannot be verified live in this workspace. |
| SMS / DLT OTP Provider | BLOCKED | Owner DLT template & SMS provider approval pending; phone OTP requests fail closed with honest message. |
| Payment Gateway | BLOCKED | No Razorpay/Cashfree/PhonePe credentials configured. Reservations operate strictly in non-payment `HELD` mode. |
| Live OCPP / Charging Telemetry | BLOCKED | Statewide PIB 2025 figure (606 installed: 165 fast / 441 slow) is cited with provenance; HEROINE-EV owned/operated/partner/planned counts remain `0` verified. |
| Chrome DevTools Attachment | BLOCKED (local) | Automated browser E2E could not attach (`DevToolsActivePort` ENOENT on local Chrome). |

## 2. Codebase & Functional Limitations

1. **Applied Flyway migration `V6`:** `V6__create_dealer_and_crm_tables.sql` seeds demo Bengaluru/Mumbai/Delhi dealer rows. Deliberately left unmodified so Flyway checksum validation is preserved. A new cleanup migration (e.g., `V14__...`) requires owner approval before creation/execution.
2. **Split Auth / OTP Login:** Password login issues a Spring Boot HttpOnly session cookie. Email OTP (`/api/auth/otp/verify`) issues a single-use verification grant token for booking/verification flows rather than creating a backend `AuthSession` cookie.
3. **Test Ride Self-Service Reschedule:** Customer cancellation is implemented (`POST /api/v1/account/test-rides/{passCode}/cancel`), but self-service rescheduling is not yet built.
4. **Live Dealer Slot Inventory:** Time windows on `/test-ride/book` are labelled `(Preferred)`; real-time dealer slot capacity integration is not yet connected.
5. **Admin Module Gaps:** Dedicated UIs for customer directory, vehicle/inventory CRUD, booking calendar, charging station verification, role mutation, and platform config remain unbuilt.

## 3. Production Status

Phase 52.0 is **NOT** declared production-ready. Real credentials, live database verification, browser E2E, and owner approvals (including Phase 50.3 deployment enablement) remain required before live launch.
