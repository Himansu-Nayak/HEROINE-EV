# HEROINE-EV — Phase 21: Security Audit

- **No Price Tampering:** `POST /api/reservations` and `POST /api/commerce/payments/initiate` recalculate pricing server-side.
- **No Fake Checkout / Success:** Gateway adapter fails closed (`503 GATEWAY_NOT_CONFIGURED`) without credentials; incomplete accessory pricing fails closed (`422 QUOTATION_REQUIRED`).
- **Timing-Safe Signature Comparison:** `safeHexOrBase64Equal` uses `node:crypto` `timingSafeEqual`.
- **No Secret Leakage:** Zero gateway credentials in code, bundles, or Git history (`tests/resend_email.test.mjs` #22 secret-leak scan passed).
- **RBAC & Ownership:** Customer bookings and admin reservation/reconciliation controls preserve existing session & role authorization (`ADMIN` / `CUSTOMER`).
