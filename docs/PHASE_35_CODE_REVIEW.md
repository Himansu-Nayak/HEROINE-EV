# HEROINE-EV — Phase 35: Independent Code Review

- **Phase 34 Branch Inspected:** `feat/heroine-phase34-recovery` (`35d1f2c20895db831e2d488b99f4d72af9993b99`).
- **PR #1 Remediation Branch Created:** `feat/heroine-pr1-security-functional-remediation` (from exact PR #1 head `e6c7385996d79c4f6f105331b68e5e1dc0e2f063`).
- **Key Findings Fixed on PR #1 Remediation Branch:**
  1. `AdminController.java`: Restricted `/api/v1/admin/users/**` & `/audit-logs` to `hasAnyRole('ADMIN','SUPER_ADMIN')` preventing `DEALER_ADMIN` privilege escalation.
  2. `AuthSessionRepository.java` & `SessionResolverService.java`: Replaced non-atomic `save()` with `touchLastUsedIfActive` (`WHERE revokedAt IS NULL AND expiresAt > :now`), closing the session revocation race.
  3. `application.yml`: Changed default profile from `dev` to `${SPRING_PROFILES_ACTIVE:prod}`.
  4. `ProdEmailService.java`: Recorded durable `NotificationEvent` entries when SMTP is unconfigured or fails.
  5. `AuthService.java` & `PasswordResetTokenRepository.java`: Fixed suspended account reactivation, invalidated all unused reset tokens (`invalidateAllUnusedForUser`), and queued `WELCOME_EMAIL` on activation.
  6. `TestRideService.java` & `TestRideController.java`: Upgraded boarding-pass codes to 10-hex-char cryptographic entropy (`SecureRandom`) and added `pass-lookup:<ip>` rate limiting.
  7. `RateLimiterService.java` & `NotificationWebhookController.java`: Bounded bucket map (`MAX_BUCKETS = 10_000`) and enforced webhook channel isolation.
  8. `verify-email/page.tsx`, `reset-password/page.tsx`, `settings/page.tsx`: Added `?token=` URL initialization + `history.replaceState` scrubbing + `refreshUser()` on logout/password change.
