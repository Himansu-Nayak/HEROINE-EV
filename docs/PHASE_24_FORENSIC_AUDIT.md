# HEROINE-EV — Phase 24: Forensic Audit

**Branch:** `feat/heroine-odisha-otp-corporate-expansion`  
**Base Commit:** `f09fecd1a6b68f5a0c6d903addb5a2ca98483d98`

## 1. Repository Findings
- **Demo Location Contamination Found:** `ConsumerHeader.tsx`, `page.tsx`, `charging/locator/page.tsx`, `dealers/page.tsx`, `ownership/service-centres/page.tsx`, `pricing/page.tsx`, `reserve/page.tsx`, `test-ride/book/page.tsx`, `contact/inquiry/page.tsx`, `ownership/roadside/page.tsx`, `menu/page.tsx`, `account/page.tsx`, and `src/data/ecosystem.ts` reference Bengaluru, Mumbai, and Delhi NCR as primary demo locations.
- **Official Logos Verified on Disk (`public/assets/brand/`):** `heroine-ev-logo.png`, `heroine-ev-emblem.png`, `heroine-ev-wordmark.png`, `kampa-infra-logo.png`, `kmmpl-logo.jpg`. Zero invented logos required.
- **OTP & Email Infrastructure:** `src/lib/email/otp-service.ts` + PostgreSQL `V10` persistence + `src/lib/email/email-templates/*` already operational; SMS OTP provider adapter and DLT readiness need to be added without using Resend for SMS.
