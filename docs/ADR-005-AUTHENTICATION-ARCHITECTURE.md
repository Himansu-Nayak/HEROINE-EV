# ADR-005: Backend-Managed Revocable HttpOnly Cookie Sessions

- **Status:** Accepted (2026-12-01)
- **Context:** HEROINE-EV requires browser authentication for the Aura Customer Portal (`/account/*`) and Admin endpoints without exposing tokens to XSS (`localStorage`) and with instant session/credential revocation.
- **Options Considered:**
  1. Stateless JWT in `localStorage` — vulnerable to XSS token theft and cannot be immediately revoked without a blocklist.
  2. Server-side opaque session token in `HttpOnly` cookie backed by SHA-256 hashed `auth_sessions` rows in PostgreSQL.
- **Decision:** Use **Option 2 — Backend-Managed Revocable Sessions via `HttpOnly` Cookie (`HEROINE_SESSION`)**.
  - 256-bit `SecureRandom` raw token sent only in `Set-Cookie: HEROINE_SESSION=...; HttpOnly; Path=/; SameSite=Lax` (`Secure` enabled in prod).
  - Only `SHA-256(token)` is persisted in PostgreSQL `auth_sessions` (`expires_at`, `revoked_at`, `user_agent`, `ip_hash`).
  - State-changing endpoints require `Content-Type: application/json` + `X-Requested-With: HEROINE-EV` (enforced via CORS preflight + `CsrfHeaderFilter`), preventing cross-origin form CSRF while keeping SPA ergonomics clean.
- **Consequences:** Zero token exposure to JS, instant single/all-device revocation, automatic invalidation on password change/reset or account disable.
