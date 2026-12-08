# HEROINE-EV — Resend Security Audit (Phase 0 Baseline)

## 1. Critical Exposure Finding (Owner Action Required)
- **7 Resend API keys (`re_*`)** were pasted into the user prompt/chat history. Because chat/prompt text is non-ephemeral and the GitHub repo is public, **all 7 keys must be treated as exposed, immediately revoked in Resend Dashboard, and replaced** by the owner directly in `.env.local` (local dev) and `/opt/heroine-ev/shared/*` (server).
- **Zero keys** from the prompt will ever be written to code, `.env`, logs, or reports.

## 2. Git History Secret Scan
- Executed `git log --all -G"re_[A-Za-z0-9]{8,}_|BEGIN (RSA|OPENSSH|EC) PRIVATE KEY|AKIA[0-9A-Z]{16}|gho_[A-Za-z0-9]{15,}" --oneline` → **0 matching commits**.

## 3. Security & Credential Controls to Implement
- Server-only env vars (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO`, `RESEND_WEBHOOK_SECRET`, `ADMIN_NOTIFICATION_EMAIL`) — **zero `NEXT_PUBLIC_` secrets**.
- `.env.example` contains placeholder keys only.
- Webhook signature verification (`svix-id`, `svix-timestamp`, `svix-signature` HMAC-SHA256 per Resend Svix spec) with replay timestamp window & idempotency.
- Secure OTP hashing (SHA-256 + per-token salt / HMAC with server secret), strict max attempts, cooldown, rate limiting, and explicit documentation of in-memory vs PostgreSQL persistence boundary.
- Automated secret-leak scan script (`tests/` / `node --test`).
