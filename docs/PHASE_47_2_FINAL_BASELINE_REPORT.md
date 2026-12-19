# HEROINE-EV — Phase 47.2 Final Baseline Report

**Final classification:** CONDITIONALLY VERIFIED

**Production readiness:** NOT READY

**Production freeze:** ACTIVE

## 1. Baseline and branch state

- Original active baseline: `feat/heroine-pr1-security-functional-remediation` at `88c8f108942901cf2eb48d28170a682ece0746a2`.
- Verified Phase 46 RC: `rc/heroine-p46-hardening` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`, parent `a7e0fa4c99faeea9fda11df0f7ab245e8c0ac2e0`.
- Shared ancestor: `13694476dbf1addcae963823f998f1b4548b5fb7`.
- Recovery branch created from the exact RC: `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`.
- The active branch ref was not changed. No merge, cherry-pick, rebase, reset, commit, push or deployment occurred.
- The active branch's three unique commits are documentation-only. No active-only application/security/migration/CI implementation was discovered after the common ancestor. The RC contains the shared Spring auth/security implementation plus commerce, configurator, reliability and V10–V13 work.

## 2. Reconciliation result

The new branch is a candidate recovery baseline because it points directly to the intact RC commit. Its tree already contains the RC commerce, configurator and reliability implementation; no source restoration or application code modification was needed. The original active branch and its Phase 44–46 documentation remain preserved on the original ref.

The RC adds V10–V13 and the associated frontend modules/routes/tests. Full path inventory and component comparison are in [PHASE_47_2_RECOVERY_INVENTORY.md](PHASE_47_2_RECOVERY_INVENTORY.md).

## 3. Database and PostgreSQL status

- V1–V13 are present. V1–V9 are byte-identical between the active and RC trees; V10–V13 are the RC migrations.
- Flyway on isolated PostgreSQL 17.8 validated 13 migrations, applied them from an empty schema and reached V13. All 13 successful history rows contain checksums. Hibernate `ddl-auto: validate` succeeded.
- Backend suite: PostgreSQL 36/36 passed; H2 36/36 passed. RC PostgreSQL concurrency/integrity test: 1/1 passed for the areas described in the PostgreSQL report.
- The local PostgreSQL test cluster used `WIN1252`; no populated existing V9-to-V13 upgrade rehearsal was performed. Repeat with production-matching encoding and representative V9 fixture before deployment selection.
- PostgreSQL details and coverage matrix: [PHASE_47_2_POSTGRESQL_VERIFICATION_REPORT.md](PHASE_47_2_POSTGRESQL_VERIFICATION_REPORT.md).

## 4. Regression and security status

- Frontend typecheck, ESLint and build exited 0. ESLint emitted one warning in generated JaCoCo output.
- Frontend Node tests: 65/65 passed. Route smoke assertions: 53 routes returned HTTP 200 and expected headers; backend-offline checks returned 503. The Windows child cleanup hung after test assertions, so wrapper exit was not clean.
- The active-only branch history contains no application implementation to selectively port; security/backend code is shared. No security control was modified in this phase.
- Current GitHub CI and npm audit were not executed. No external provider integration or live payment workflow was tested.
- Full results: [PHASE_47_2_REGRESSION_REPORT.md](PHASE_47_2_REGRESSION_REPORT.md) and [PHASE_47_2_SECURITY_RECONCILIATION_REPORT.md](PHASE_47_2_SECURITY_RECONCILIATION_REPORT.md).

## 5. Commercial and payment blockers

- Veloce Urban remains ₹1,14,900 in V3 seed and ₹1,19,900 in frontend data. No price was changed or selected. **Written owner confirmation is required** before any commercial amount is synchronized or treated as approved.
- Payment initiation remains disabled/fail-closed. No real or sandbox payment was attempted. The inspected webhook records verified events but does not update payment/order settlement state. Payment concurrency and refund workflows remain unverified.
- Existing accessories remain quotation-only where prices are unconfirmed.

## 6. Files created in Phase 47.2

1. `docs/PHASE_47_2_RECOVERY_INVENTORY.md`
2. `docs/PHASE_47_2_MIGRATION_RECOVERY_REPORT.md`
3. `docs/PHASE_47_2_POSTGRESQL_VERIFICATION_REPORT.md`
4. `docs/PHASE_47_2_REGRESSION_REPORT.md`
5. `docs/PHASE_47_2_SECURITY_RECONCILIATION_REPORT.md`
6. `docs/PHASE_47_2_FINAL_BASELINE_REPORT.md`

No application code, existing migration, price, production configuration, or tracked RC file was modified. Seven untracked reports from Phase 47/47.1 remain preserved. No report was overwritten.

## 7. Final Git state and remaining approvals

After report creation, the worktree is the recovery branch with only the six new Phase 47.2 reports plus the seven preserved Phase 47/47.1 untracked reports. Final `git diff --check` passed; a separate trailing-whitespace scan of all six new reports found none. Tracked diff is empty. Original active and RC refs remain unchanged.

Before treating this branch as the organization-wide authoritative baseline or beginning Phase 48, the owner should review this recovery branch and approve its adoption. A separate written Veloce Urban price decision is required for any customer-facing pricing reconciliation. Payment activation requires payment-owner/provider approval and verified end-to-end sandbox tests. A populated V9-to-V13 migration rehearsal should use an isolated, production-matching PostgreSQL environment.

**Stop condition:** Recovery branch is independently reviewable and its clean-install PostgreSQL gate passed. No merge, push, payment activation, price change, deployment or EV-management feature work was performed. Await owner review.
