# HEROINE-EV — Phase 36: Password Recovery Acceptance

- **Playwright Browser Verification (`/account/verify-email?token=...`, `/account/reset-password?token=...`, `/account/forgot-password`):**
  - Verified `?token=` query parameter initializes `#verify-token` and `#reset-token` inputs automatically.
  - Verified `window.location.search` is scrubbed to `""` via `window.history.replaceState` to prevent token leakage.
  - Verified short-password client validation triggers `role="alert"`.
- **Spring Boot Security (`Phase36SecurityRegressionTest`):**
  - Verified `resetPassword` updates BCrypt password hash, invalidates **all** other unused `PasswordResetToken` rows (`invalidateAllUnusedForUser`), and revokes all active `AuthSession` rows (`revokeAllForUser`).
