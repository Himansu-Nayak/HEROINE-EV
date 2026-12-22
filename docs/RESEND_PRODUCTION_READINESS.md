# HEROINE-EV — Resend Production Readiness & Handover

**Branch:** `feat/heroine-resend-email-integration`
**Deployment Status:** **FROZEN — NOT DEPLOYED TO PRODUCTION**

## 1. Mandatory Pre-Production Actions (Blocked on Owner / External Infra)
1. **Revoke & Replace Exposed Keys:** The 7 Resend API keys (`re_*`) shared in the prompt/chat must be **revoked** in Resend Dashboard. Generate replacement keys and place them **only** in `.env.local` (dev) and server-side `/opt/heroine-ev/shared/*` (prod).
2. **Verify Sending Domain (`heroineev.com`):** Confirm SPF/DKIM DNS records in Resend match `RESEND_FROM_EMAIL=HEROINE-EV <no-reply@heroineev.com>`.
3. **Configure Webhook Secret:** Register `https://heroineev.com/api/webhooks/resend` in Resend Dashboard and set `RESEND_WEBHOOK_SECRET=whsec_...` on the server.
4. **Persistence Boundary Note:** Next.js `email-store.ts` and `otp-service.ts` use `in-memory-process` storage (`persistenceMode: 'in-memory-process'`). For multi-instance horizontal scaling, migrate OTP & email outbox storage to Spring Boot PostgreSQL (`heroine_ev_db`).
5. **Payment Gateway:** Online payment gateway remains unintegrated (`HELD` non-payment allocation holds only).
