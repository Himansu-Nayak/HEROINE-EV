# HEROINE-EV — PHASE 15.10 RATE LIMITING & LOCKOUT REPORT

**Date:** 2026-12-01

- **Architecture (`RateLimiterService.java`):** In-memory `ConcurrentHashMap<String, Deque<Long>>` sliding-window limiter (`register: 10/60s`, `login: 15/60s`, `resend: 5/60s`, `forgot: 5/60s`, `reset: 10/60s`), returning `429 RATE_LIMITED`.
- **IP Spoofing Fix:** `AuthController.extractClientIp` now defaults `app.security.trust-forwarded-headers` to `false` so attackers cannot spoof `X-Forwarded-For` to bypass IP rate limits.
- **Account Lockout:** `5` consecutive failed logins lock the account for `15 minutes` (temporary, auto-clears after expiry on valid login — prevents permanent DoS lockout).
- **Production Limitation:** In-memory rate limiting is single-instance only; **Redis/Upstash** distributed rate limiting is required before multi-instance production deployment.
