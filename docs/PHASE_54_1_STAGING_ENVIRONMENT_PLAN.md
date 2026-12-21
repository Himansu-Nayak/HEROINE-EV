# HEROINE-EV — Phase 54.1 Staging Environment Plan

**Date:** 22 December 2026

An isolated `staging` environment requires:
- Dedicated subdomain (e.g., `staging.heroineev.com`) and TLS certificate.
- Separate frontend & backend systemd services and ports.
- Separate PostgreSQL 17 database (`heroine_ev_staging_db`) and least-privilege credentials.
- Separate `OTP_HASH_SECRET`, Resend sender/API key/webhook secret, and test mailbox.
- Independent logs, backup directory, and GitHub Environment `staging` with reviewer protection.
- Zero shared production credentials or customer data.
