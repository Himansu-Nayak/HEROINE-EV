# HEROINE-EV — Phase 26: Payment Lifecycle Audit

- **Activation Status:** Payment collection remains **paused** (`GATEWAY_NOT_CONFIGURED`). No gateway was selected or activated.
- **Webhook Deduplication Hardening:** Updated `src/app/api/commerce/webhooks/payment/route.ts` to persist verified Razorpay and Cashfree webhook events in `payment_webhook_events` (`V11`, `UNIQUE (provider, event_id)`) with SHA-256 `raw_payload_hash` and `duplicate` flag.
- **State & Signature Safety:**
  - Unauthenticated or invalidly signed webhooks return `401`.
  - Unconfigured gateway secrets return `503`.
  - Quotation-required configurations remain blocked from online payment (`422 QUOTATION_REQUIRED`).
  - Frontend requests cannot override `payment` or `vehicle_orders` status.
