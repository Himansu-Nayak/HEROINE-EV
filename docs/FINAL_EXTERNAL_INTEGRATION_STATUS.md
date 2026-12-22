# HEROINE-EV — Final External Integration Status

**Date:** 22 December 2026

| Provider / Service | Required Env / Config | Status |
| --- | --- | --- |
| Resend Email / OTP | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET` | **BLOCKED** (`.env` absent) |
| SMS / DLT OTP | Owner DLT template & SMS provider credentials | **BLOCKED** (fails closed) |
| PostgreSQL (live) | `DB_URL` / `PGHOST` / `PGPASSWORD` | **BLOCKED** (H2 verified only) |
| Payment Gateway | Razorpay / Cashfree / PhonePe credentials | **BLOCKED** (`HELD` mode only) |
| Production VPS / GitHub Environment | Phase 50.3 `production` env & secrets | **BLOCKED** (owner-gated) |
