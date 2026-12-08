# HEROINE-EV — Phase 15: Security & Payment Assessment Report

## 1. Security Verification
- **Credential Incident:** 7 prompt-exposed `re_*` keys were never written to code/Git/bundles; owner revocation confirmation pending.
- **OTP Security:** CSPRNG 6-digit codes, HMAC-SHA256 hashed (`OTP_HASH_SECRET`), 10-min TTL, 5 max attempts, 60s cooldown, distributed IP rate limit (`10/15m`), `FOR UPDATE` single-use consumption, generic anti-enumeration responses.
- **Admin & Dealer Authorization:** `/api/admin/email-health` gates on `heroine_session` via `/api/v1/auth/me` (`ADMIN`/`DEALER_ADMIN`), never exposes API keys or OTPs; dealer routing uses `AUTHORIZED_DEALER_EMAILS`.
- **Dependency Audit:** `npm audit` `1` transitive `low` (`minimatch`), `0` moderate/high/critical.

## 2. Phase 7 — Payment Gateway Assessment & Integration Plan
- **Current State:** **NOT INTEGRATED.** Reservations operate as non-payment `HELD` holds (`72h` expiry). `payment-notifications.ts` strictly enforces `webhookVerified: true`, `orderReference`, `paymentId`, and positive `INR` amount.
- **Required Future Implementation Plan (When Owner Selects Provider & Supplies Keys):**
  1. Server-side payment order creation (`payment_orders` Flyway table + server-computed INR amount).
  2. Provider webhook endpoint with HMAC signature verification and idempotent `payment_id` storage.
  3. Server-side status verification transitioning `Reservation` `HELD` → `CONFIRMED` only on verified capture.
  4. Refund & reconciliation ledger + verified `dispatchVerifiedPaymentNotification(...)` receipt dispatch.
