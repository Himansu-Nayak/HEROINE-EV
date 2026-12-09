# HEROINE-EV — Phase 27: Payment Webhook Security Audit

- **Files Audited:** `src/app/api/commerce/webhooks/payment/route.ts`, `src/lib/commerce/gateway-adapter.ts`.
- **Verified Controls:**
  - Raw request body HMAC-SHA256 verification for Razorpay (`x-razorpay-signature`) and Cashfree (`x-webhook-signature` + `x-webhook-timestamp` with 300s replay window).
  - Forged signatures, invalid JSON, missing secrets (`503`), and expired Cashfree replay timestamps (`401`) are rejected.
  - Verified events are deduplicated idempotently in `payment_webhook_events` (`UNIQUE (provider, event_id)`).
  - Payment initiation remains blocked (`503 GATEWAY_NOT_CONFIGURED` / `422 QUOTATION_REQUIRED`); no live payments or customer charges are enabled.
- **Finding (LOW):** When a future gateway is selected by the owner, webhook processing should also link `provider_order_id` to `payments`/`vehicle_orders` for amount/currency cross-verification before marking `CONFIRMED`.
