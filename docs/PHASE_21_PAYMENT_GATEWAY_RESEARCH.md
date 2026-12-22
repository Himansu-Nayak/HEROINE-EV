# HEROINE-EV — Phase 21: Payment Gateway Research

Comparison of Indian INR payment gateway candidates based on official API documentation:

| Dimension | Razorpay | Cashfree Payments | PhonePe PG (v2) |
| --- | --- | --- | --- |
| **Integration Model** | Orders API + Standard Checkout | Orders API + Drop-in / JS SDK | Standard Checkout v2 (OAuth `O-Bearer` + JSON) |
| **INR & Methods** | INR: UPI, Cards, NetBanking, Wallets, EMI | INR: UPI, Cards, NetBanking, Wallets, EMI | INR: UPI, Cards, NetBanking |
| **Checkout Signature** | `HMAC-SHA256(order_id + "|" + payment_id, key_secret)` | Server-side Order Status API / signed callback | Server-side Order Status API (`O-Bearer`) |
| **Webhook Verification** | `X-Razorpay-Signature`: `HMAC-SHA256(rawBody, webhookSecret)` (hex) | `x-webhook-signature`: `Base64(HMAC-SHA256(timestamp + rawBody, clientSecret))` | `x-phonepe-checksum-signature` (HMAC) or Basic Auth `Authorization` |
| **Refunds** | Refunds API + `refund.created` / `refund.processed` webhooks | Refunds API + `REFUND_STATUS_WEBHOOK` | `/payments/v2/refund` + `pg.refund.completed` / `pg.refund.failed` |
| **Sandbox** | Test Mode API Keys | Sandbox `client_id` / `client_secret` | `api-preprod.phonepe.com/apis/pg-sandbox` |
| **Owner Status** | **Not Selected / Not Configured** | **Not Selected / Not Configured** | **Not Selected / Not Configured** |
