# PHASE 43 — OWNER DECISION & EXTERNAL INTEGRATION REGISTER

| Item | Current State | Required Owner Action |
|---|---|---|
| **Veloce Urban Base Price** | `V3`: `₹1,14,900` vs `src/data/vehicles.ts`: `₹1,19,900` | Confirm official INR price and authorize update. |
| **Payment Gateway (`V11`)** | Fail-closed / disabled (`HELD` only on PR #1) | Select gateway (Razorpay / Cashfree / PhonePe PG V2), complete KYC, supply keys. |
| **Live Email (Resend)** | Local SMTP sink verified | Supply live `RESEND_API_KEY`, verified domain, HTTPS webhook endpoint. |
| **Live SMS / WhatsApp** | Mock HTTP server verified (`Phase42NotificationAndSecurityTest`) | Complete Indian DLT registration & Meta WhatsApp approval, supply keys. |
| **GitHub Push / PR Merge / Deploy** | Release freeze active (`7267dfb` local) | Authorize sequential merge (`7267dfb` → PR #1 → retarget PR #2) and deployment. |
