# HEROINE-EV — Phase 21: Commerce Risk Register

| Risk ID | Risk | Mitigation |
| --- | --- | --- |
| `C21-01` | Browser submitting tampered INR amount or fake `SUCCESS` status | Server recalculates all totals in `calculateAuthoritativePricing()`; payment verification requires cryptographic HMAC signature & server-side state machine |
| `C21-02` | Fake payment simulation treated as production checkout | Fail-closed `PaymentGatewayAdapter` returns `GATEWAY_NOT_CONFIGURED` unless authorized credentials exist; checkout UI explicitly displays **Non-Payment Allocation Hold** when no gateway is configured |
| `C21-03` | Incomplete accessory pricing (`Price to be announced`) charged as ₹0 | `pricingComplete: false` blocks online payment initiation and displays `Quotation Required` |
| `C21-04` | Duplicate webhook delivery issuing duplicate receipts/refunds | Unique `(provider, event_id)` constraint in `payment_webhook_events` + idempotency keys on Resend notifications |
| `C21-05` | Cross-customer IDOR or cross-dealer data exposure | Enforce `userId` ownership on customer endpoints and `dealerId` scoping on dealer endpoints; RBAC `ADMIN` required for reconciliation/refunds |
