# HEROINE-EV — Phase 22: Payment Provider Decision

**Status:** **OWNER DECISION REQUIRED** (No provider selected or configured)

| Criterion | Razorpay | Cashfree Payments | PhonePe Payment Gateway V2 |
| --- | --- | --- | --- |
| **Indian Merchant Onboarding** | PAN, GST/business docs, bank account KYC | PAN, business docs, bank account KYC | PhonePe Business merchant onboarding & KYC |
| **Sandbox Availability** | Instant Test Mode keys (`rzp_test_*`) | Sandbox `client_id` / `client_secret` | `api-preprod.phonepe.com/apis/pg-sandbox` |
| **INR Methods** | UPI, Cards, NetBanking, Wallets, EMI | UPI, Cards, NetBanking, Wallets, EMI | UPI, Cards, NetBanking |
| **Order Initiation API** | Orders API (`POST /v1/orders`) | Orders API (`POST /pg/orders`) | Standard Checkout v2 (`O-Bearer` OAuth + JSON) |
| **Checkout Signature** | `HMAC-SHA256(order_id + "\|" + payment_id, key_secret)` | Server Order Status API (`GET /pg/orders/{id}`) | Server Order Status API (`O-Bearer`) |
| **Webhook Verification** | `X-Razorpay-Signature` (`HMAC-SHA256(rawBody, webhookSecret)`) | `x-webhook-signature` (`Base64(HMAC-SHA256(timestamp + rawBody, clientSecret))`) | `x-phonepe-checksum-signature` (HMAC) or Basic Auth |
| **Refunds & Reconciliation** | Refunds API + `refund.processed` webhook + Settlements API | Refunds API + `REFUND_STATUS_WEBHOOK` + Settlements API | `/payments/v2/refund` + `pg.refund.completed` webhook |
| **Commercial Terms** | Standard domestic MDR/platform fee schedule (verify current quote with provider) | Standard domestic MDR/platform fee schedule (verify current quote with provider) | Standard domestic MDR/platform fee schedule (verify current quote with provider) |

**Owner Action Required:** Select one provider (`Razorpay`, `Cashfree Payments`, or `PhonePe Payment Gateway V2`) and supply sandbox credentials to proceed with Phase 4–11.
