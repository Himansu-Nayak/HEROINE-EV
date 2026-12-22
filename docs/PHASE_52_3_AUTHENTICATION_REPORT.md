# HEROINE-EV — Phase 52.3 Authentication Evidence

**Date:** 22 December 2026

| Capability | Verification | Status |
| --- | --- | --- |
| `POST /api/v1/auth/otp/request` (enumeration-safe, rate limited) | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| `POST /api/v1/auth/otp/verify` (invalid rejected `401`) | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| HttpOnly `HEROINE_SESSION` cookie issued via `AuthSession` | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| Single-use OTP replay protection (`401` on reuse) | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| Customer OTP session denied `/api/v1/admin/users` (`403`) | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| Logout revokes OTP-issued session (`401` on `/me`) | `Phase523OtpSessionBridgeTest` | **VERIFIED** |
| Raw OTP never stored in `notification_events` or logs | Code audit (`AuthService.requestOtpLogin`) | **VERIFIED** |
| Direct SMTP/Resend dispatch of raw OTP code from Spring Boot | Pending live email credentials & `EmailService` template hookup | **BLOCKED** |
| Live Resend email delivery & browser E2E | Missing `.env` / Chrome DevTools attachment | **BLOCKED** |
