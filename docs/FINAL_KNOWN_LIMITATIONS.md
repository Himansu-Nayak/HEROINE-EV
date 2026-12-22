# HEROINE-EV — Final Known Limitations

**Date:** 22 December 2026

1. **External credentials absent (`.env`)** — Resend, SMS/DLT, PostgreSQL, payment gateway.
2. **Spring Boot OTP email dispatch hookup** — `AuthService.requestOtpLogin` queues metadata only (no plaintext OTP persisted); live provider dispatch requires `EmailService.sendLoginOtpEmail` + live credentials.
3. **Legacy `V6` demo dealer rows** — Applied migration preserved untouched; awaiting approval for forward `V14` cleanup.
4. **Unbuilt admin UIs** — Vehicle/inventory CRUD, booking calendar, charging station verification, role assignment mutation, platform config editor.
5. **Live dealer slot inventory** — Booking windows are labelled `(Preferred)`.
6. **Chrome DevTools browser E2E** — `DevToolsActivePort` ENOENT on local Chrome.
7. **Phase 50.3 deployment enablement** — Preserved untouched, owner-gated.
