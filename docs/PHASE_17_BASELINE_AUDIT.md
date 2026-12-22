# HEROINE-EV — Phase 17: Baseline Audit

**Date:** 2026-12-08
**Branch:** `feat/heroine-resend-email-integration`
**Starting Commit:** `f96f814b11f34c2fc47cb371969c7372c1fc013d` (preserving `37fc564`, `0e7fbcc`, `6316d06`)

## 1. Installed Stack & Configuration
- **Next.js:** `^16.0.0` (`16.4.6` Turbopack)
- **Resend SDK:** `^6.42.0`
- **PostgreSQL Client (`pg`):** `^8.23.1`
- **Flyway Migrations (`backend/src/main/resources/db/migration/`):** `V1`–`V10`
- **Gitignore:** `.env` and `.env*.local` ignored.
- **`.env.local` Status:** Not present (`RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `OTP_HASH_SECRET`, `DATABASE_URL`, `ADMIN_NOTIFICATION_EMAIL` all `false` in process env).
- **Local PostgreSQL (`127.0.0.1:5432`, DB `HEROINE-EV`):** Connected (`PostgreSQL 17.8`), Flyway at `V9` (ready for local `V10` application).
