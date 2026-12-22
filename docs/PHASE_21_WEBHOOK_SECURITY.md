# HEROINE-EV — Phase 21: Webhook Security

- **Endpoint:** `POST /api/commerce/webhooks/payment` (`src/app/api/commerce/webhooks/payment/route.ts`)
- **Raw Body Validation:** Reads `await request.text()` before parsing JSON.
- **Razorpay:** Verifies `X-Razorpay-Signature` via `HMAC-SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET)` with `timingSafeEqual`.
- **Cashfree:** Verifies `x-webhook-signature` via `Base64(HMAC-SHA256(x-webhook-timestamp + rawBody, CASHFREE_SECRET_KEY))` and enforces a `300s` replay window.
- **Persistence:** Flyway `V11` creates `payment_webhook_events` with `CONSTRAINT uq_payment_webhook_provider_event UNIQUE (provider, event_id)` to prevent duplicate event processing.
- **Live Provider Round-Trip:** **BLOCKED** until owner configures gateway webhook secrets and an authorized HTTPS callback URL.
