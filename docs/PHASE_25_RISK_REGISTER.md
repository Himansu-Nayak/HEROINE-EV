# HEROINE-EV — Phase 25: Risk Register

| Risk ID | Risk | Mitigation |
| --- | --- | --- |
| `P25-01` | `LOGIN` OTP used to authorize `RESERVATION` or `SERVICE_BOOKING` | Hash challenge key by `email + "|" + purpose` in `otp-service.ts` and bind `purpose` inside signed `verificationToken` |
| `P25-02` | `UnifiedOtpPanel` failing silently due to `otp` vs `otpCode` mismatch | Fixed `UnifiedOtpPanel.tsx` to send `otpCode` and read `emailConfigured` |
| `P25-03` | Double-click / retry creating duplicate reservations or test rides | Added server-side duplicate & idempotency guard in `/api/reservations` and `/api/test-rides` |
| `P25-04` | Promising physical service in Odisha districts with unverified coverage | `routeOdishaServiceRequest()` classifies unverified districts into `CENTRAL_ODISHA_OPERATIONS_QUEUE` and surfaces `SERVICE_COVERAGE_UNVERIFIED` |
| `P25-05` | Blocking emergency roadside requests behind OTP | `/api/roadside` and `/ownership/roadside` remain non-blocked by OTP |
