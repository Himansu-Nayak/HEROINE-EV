# HEROINE-EV — Phase 35: Provider Integration Report

- **Email (SMTP / Resend):** Fails closed when unconfigured (`ProdEmailService` queues `NotificationEvent`; Next.js `resend-client.ts` uses mock transport in tests). **BLOCKED** on owner credentials.
- **SMS / WhatsApp:** Disabled and fail-closed pending owner provider selection, TRAI DLT, and Meta WhatsApp Business onboarding. **BLOCKED**.
- **Payments:** Disabled (`GATEWAY_NOT_CONFIGURED`). **BLOCKED**.
