# HEROINE-EV — Phase 36: PR #1 Review Thread Status

- All 29 PR #1 review threads remain **open on GitHub** until `feat/heroine-pr1-security-functional-remediation` is authorized for push/integration into PR #1.
- **Locally Verified & Tested via `Phase36SecurityRegressionTest` + `phase35_pr1_remediation.test.mjs` + `phase36_browser_e2e.mjs`:**
  - Suspended user reactivation (`4830947635`): **FIXED & TESTED**
  - Session revocation race (`4830947643`): **FIXED & TESTED**
  - Insecure default `dev` Spring profile (`4830947652`, `4830947866`): **FIXED & TESTED**
  - Silent ProdEmailService failure (`4830947660`): **FIXED & TESTED**
  - Dealer admin privilege escalation (`4830947833`): **FIXED & TESTED (`403 Forbidden`)**
  - Password reset token reuse (`4830947670`): **FIXED & TESTED**
  - Guessable boarding-pass codes & lookup rate limit (`4830947688`, `4830947842`, `4830965827`): **FIXED & TESTED**
  - Webhook channel mismatch (`4830947716`): **FIXED & TESTED (`ignored_channel_mismatch`)**
  - Rate limiter unbounded map (`4830947854`): **FIXED & TESTED**
  - `?token=` emailed link handling (`4830965839`) & client `logoutAll` state (`4830965847`): **FIXED & PLAYWRIGHT TESTED**
