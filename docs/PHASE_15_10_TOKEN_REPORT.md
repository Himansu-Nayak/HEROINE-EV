# HEROINE-EV — PHASE 15.10 TOKEN & PASSWORD REPORT

**Date:** 2026-12-01

- **Token Generation & Storage (`TokenHashUtil.java`):** 256-bit `SecureRandom` URL-safe tokens; only `SHA-256` hex digests (64 chars) are stored in `verification_tokens`, `password_reset_tokens`, and `auth_sessions`. Raw tokens are never persisted or logged in `prod`.
- **Atomic Single-Use Enforcement (`VerificationTokenRepository`, `PasswordResetTokenRepository`):** `markUsedIfValid(id, now)` executes an atomic `UPDATE ... WHERE usedAt IS NULL AND expiresAt > :now`, preventing concurrent double-use or replay (`400 BAD_REQUEST` on second use).
- **Cross-Token Isolation:** Verification tokens are rejected on `/api/v1/auth/reset-password` (`400`); reset tokens are rejected on `/api/v1/auth/verify-email` (`400`).
- **Password Policy (`PasswordPolicyValidator`, `BCryptPasswordEncoder(12)`):** Enforces 8–72 byte length, common-password rejection, and zero password hash exposure in `AuthUserView` / `ProfileView`.
