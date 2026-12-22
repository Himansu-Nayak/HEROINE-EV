# HEROINE-EV — PHASE 15.10 DATABASE SECURITY REPORT

**Date:** 2026-12-01

- **Schema & Migrations (`V1`–`V5`):** Zero destructive SQL (`DROP`, `TRUNCATE`, `DELETE`); `V4` & `V5` applied cleanly to `HEROINE-EV` (`PostgreSQL 17.8`) after `HEROINE-EV_TEST` verification and `HEROINE-EV-phase15-pre-backup.dump` (`24,507 bytes`).
- **Constraints & Indexes:** `uq_users_email`, `uq_users_normalized_email`, `uq_auth_sessions_token_hash`, `uq_verification_tokens_hash`, `uq_password_reset_tokens_hash`, foreign keys with `ON DELETE CASCADE`, and expiration/user indexes verified.
- **Secret Hygiene:** Credentials stored only in gitignored `backend/.env`; `*.dump` gitignored; parameterized JPA queries prevent SQL injection.
