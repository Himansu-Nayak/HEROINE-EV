# HEROINE-EV — Phase 21: Payment Gateway Decision

- **Current Status:** **OWNER ACTION REQUIRED — NO GATEWAY SELECTED OR CONFIGURED**
- **Env Presence Check:** `RAZORPAY_KEY_ID=false`, `RAZORPAY_KEY_SECRET=false`, `RAZORPAY_WEBHOOK_SECRET=false`, `CASHFREE_APP_ID=false`, `CASHFREE_SECRET_KEY=false`, `PHONEPE_MERCHANT_ID=false`, `PHONEPE_SALT_KEY=false`.
- **Provider-Agnostic Adapter (`src/lib/commerce/gateway-adapter.ts`):**
  - Supports Razorpay (Orders API + `HMAC-SHA256` checkout & `X-Razorpay-Signature` webhook), Cashfree (`x-webhook-timestamp + rawBody` Base64 `HMAC-SHA256`), and PhonePe PG v2 (`O-Bearer` + HMAC/Basic Auth).
  - Fails closed with `503 GATEWAY_NOT_CONFIGURED` when no authorized gateway credentials exist.
- **Owner Action Required:** Select one Indian INR gateway (Razorpay, Cashfree, or PhonePe PG), complete merchant KYC, and configure sandbox credentials in `.env.local` / server secrets before running live sandbox checkout tests.
