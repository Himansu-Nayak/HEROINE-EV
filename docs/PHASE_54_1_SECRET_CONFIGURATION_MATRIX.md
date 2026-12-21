# HEROINE-EV — Phase 54.1 Secret Configuration Matrix

**Date:** 22 December 2026 (names only — **NO secret values**)

| Variable / Secret | Scope | Classification |
| --- | --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` / `DATABASE_URL` | Backend / Frontend | **REQUIRED** |
| `OTP_HASH_SECRET` (≥32 chars) | Frontend | **REQUIRED** |
| `NEXT_PUBLIC_SITE_URL` (`https://...`), `NEXT_PUBLIC_API_BASE_URL` | Frontend | **REQUIRED** |
| `RESEND_API_KEY` (`re_...`), `RESEND_FROM_EMAIL` (`@heroineev.com`), `RESEND_WEBHOOK_SECRET` | Frontend / Backend | **REQUIRED** |
| `ADMIN_NOTIFICATION_EMAIL` | Frontend | **REQUIRED** |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` (for `ProdEmailService`) | Backend | **REQUIRED** (for Spring OTP email) |
| SSH private key, host, username, port, pinned `known_hosts` | GitHub Environment | **REQUIRED** (for deploy) |
| `PRODUCTION_ENVIRONMENT_READY`, `PRODUCTION_DEPLOY_ENABLED` | GitHub Repo Vars | **REQUIRED** (gate flags) |
| SMS / DLT credentials | Backend | **CONDITIONAL** (optional future channel) |
| Payment gateway keys (Razorpay/Cashfree/PhonePe) | Backend | **CONDITIONAL** (non-payment `HELD` mode active) |
