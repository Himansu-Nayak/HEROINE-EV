# HEROINE-EV — PRODUCTION GAP ANALYSIS (PHASE 13H)

**Date:** 2026-12-01  
**Current State:** Interactive Frontend + Validation Prototype (no persistent backend, no live payments, no live OAuth/IoT).

---

## Priority Classification
- **P0:** Critical before production launch
- **P1:** Required for primary customer journey
- **P2:** Required for operational maturity
- **P3:** Future enhancement

---

## Domain-by-Domain Gap Matrix

| Domain | Current Prototype State | Required for Production | Priority |
|---|---|---|---|
| **Authentication** | `/account/login` accepts any `email` with `@` and 4+ char OTP; redirects to `/account` | OAuth 2.0 / OIDC (Auth0 / Cognito), HTTP-only signed session cookies, registration, password/OTP reset, rate-limited login | **P0** |
| **Customer Portal** | Static demo data + `localStorage` VIN/settings simulation across `/account/*` | Authenticated API endpoints, real vehicle ownership & VIN binding, persistent bookings/service history/documents | **P0** |
| **Reservations** | `/reserve` + `POST /api/reservations` returns random `RES-XXXXXX` with `PROTOTYPE_HELD` | DB persistence, inventory lock, Razorpay/Stripe payment gateway, webhook reconciliation, refund/cancellation workflow, email/SMS receipt | **P0** |
| **Test Rides** | `/test-ride/book` + `POST /api/test-rides` returns `HRN-XXX-YYY` | DB persistence, live dealer DMS slot availability, dealer assignment, reschedule/cancel API, SMS/WhatsApp/email pass dispatch | **P1** |
| **Service** | `/ownership/service/book` + `POST /api/service-bookings` returns `SVC-XXXXX` | Workshop bay availability, technician assignment, job-card status tracking, owner notifications | **P1** |
| **Warranty** | `/ownership/warranty` + `POST /api/warranty-claims` returns `WRN-XXXX` | Owner/VIN verification, secure document/photo upload (presigned S3 + malware scan), claim adjudication workflow, finalized warranty terms | **P1** |
| **Roadside Assistance** | `/ownership/roadside` + `POST /api/roadside` returns `SOS-XXXX` | Real-time dispatch integration, verified GPS/phone callback routing, SLA escalation & ops console | **P0** (safety-critical if exposed live) |
| **Dealer Ecosystem** | Static demo studios marked `(Demo Location)` + static map image | Verified dealership CMS/DB, real operating hours, Google Maps / Mapbox live routing, dealer-level booking sync | **P1** |
| **Newsletter** | `POST /api/newsletter` validates email and returns 200 | Double opt-in consent storage, ESP integration (SES/Resend/Mailchimp), duplicate check, one-click unsubscribe | **P2** |
| **Careers** | `/careers` + `POST /api/careers` accepts portfolio URL + note | ATS integration (Greenhouse/Lever), secure resume PDF upload & virus scan, candidate privacy compliance | **P2** |
| **Support** | `/ownership/support` + `POST /api/support` returns `SUP-XXXXX` | CRM ticket creation (Zendesk/Freshdesk), SLA routing, email thread updates | **P2** |
| **Observability & Abuse** | No rate limiting, no CAPTCHA, no structured logging | Edge/Redis rate limiting on all POST routes, Turnstile/hCaptcha on public forms, OpenTelemetry + PII-safe logging | **P0** |
