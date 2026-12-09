# PHASE 37 — DEFECT & HARNESS REMEDIATION LOG

| Item | Finding During Phase 37 | Resolution | Verification |
|---|---|---|---|
| Full-stack E2E offline backend gap | `phase36_browser_e2e.mjs` only started Next.js, causing `/reserve` and `/test-ride/book` to report offline backend. | Built `tests/phase37_fullstack_e2e.mjs` orchestrating PostgreSQL 17 + Spring Boot (`prod` profile with local SMTP sink) + Next.js + Playwright. | `tests/phase37_fullstack_e2e.mjs` exited `0` with all 9 steps passing. |
| MIME `7bit` token decoding bug in test sink | `decodeQuotedPrintable()` stripped `=<2 hex>` sequences inside `7bit` emails when tokens happened to follow `=` with hex chars. | Restricted Quoted-Printable decoding strictly to messages with `Content-Transfer-Encoding: quoted-printable`. | Verification & reset token links parsed reliably. |
| JVM cold-start race during parallel Next.js boot | Spring Boot cold JVM startup occasionally exceeded 120s when Next.js booted concurrently. | Increased health-check wait timeout to 180s and added startup tail diagnostics. | Clean exit `0` run achieved. |
| Unused local variables in `tests/phase37_fullstack_e2e.mjs` | ESLint reported 2 unused variable warnings (`cityForDup`, `trInputs`). | Removed both unused variables. | Re-verified with `npm run lint`. |

## Verdict
**RESOLVED**
