# HEROINE-EV — Phase 36: Registration & Login Browser Acceptance

- **Playwright Browser Checks (`/account/login`, `/account/register`):** Verified form rendering, client validation (`role="alert"`), and zero console/page errors across desktop and mobile viewports.
- **Backend Integration (`AuthSecurityIntegrationTest` + `Phase36SecurityRegressionTest`):**
  - Registration creates `users` (`PENDING_VERIFICATION`), `customers`, and `verification_tokens`, and queues `VERIFY_EMAIL` (`DevEmailService`).
  - Email verification activates `ACTIVE` and queues `WELCOME_EMAIL` once.
  - Login creates HttpOnly `auth_sessions` cookie; `SUSPENDED` accounts remain `SUSPENDED` after 6 failed logins and cannot reactivate.
- **External Provider Status:** Live SMTP/Resend inbox delivery remains **BLOCKED** pending owner credentials.
