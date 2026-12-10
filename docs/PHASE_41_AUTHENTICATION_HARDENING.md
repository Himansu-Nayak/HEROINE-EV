# PHASE 41 — AUTHENTICATION HARDENING

- `HEROINE_SESSION` `HttpOnly` cookie verified across Spring Boot `MockMvc` (`Phase41BackendAssuranceTest`) and Playwright Chromium (`tests/phase37_fullstack_e2e.mjs`).
- Verification and password-reset tokens are SHA-256 hashed, single-use, and stripped from browser URL history via `window.history.replaceState`.
- Password reset revokes all active sessions (`401` confirmed); wrong current password on `/api/v1/account/password` returns `401 Unauthorized`.
- `RateLimiterService` enforces `429 RATE_LIMITED` with bounded `10,000`-bucket eviction.
