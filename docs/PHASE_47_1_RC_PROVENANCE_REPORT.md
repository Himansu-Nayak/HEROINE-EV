# Phase 47.1 — Phase 46 RC Provenance

## Status

**VERIFIED (local Git object and tree); NOT VERIFIED as a published or currently remote branch.** No checkout, ref, or object was changed.

## References and ancestry

| Ref | Commit | Finding |
|---|---|---|
| Active `feat/heroine-pr1-security-functional-remediation` | `88c8f108942901cf2eb48d28170a682ece0746a2` | Local active branch, HEAD unchanged during audit |
| Phase 46 hardened RC `rc/heroine-p46-hardening` | `06c45a1e311e342ade3a6b3744984ca7a80723d1` | Branch exists locally; complete commit/tree objects resolve |
| RC parent | `a7e0fa4c99faeea9fda11df0f7ab245e8c0ac2e0` | Parent of hardened RC commit resolves |
| Unified RC | `rc/heroine-unified-release-candidate` at `94072ea63b16db256870587fe82406f0e76e7186` | Present locally; ancestor to hardened RC by history |
| Merge base | `13694476dbf1addcae963823f998f1b4548b5fb7` | Common ancestry of active branch and hardened RC |

`git cat-file -t` reports `commit`; the exact commit tree resolves; `git show` reports parent `a7e0fa4…`; and `git fsck --connectivity-only rc/heroine-p46-hardening` exited 0 with no missing-object errors. It printed unrelated dangling objects, which are not needed for the RC ref. Public `origin` heads previously queried do not list either RC branch or the active branch; no additional remote recovery was attempted in this task.

`git rev-list --left-right --count rc/heroine-p46-hardening...HEAD` is `27 3`, merge base above. `git diff --stat rc/heroine-p46-hardening...HEAD` reports 40 documentation-only changed paths, +485/-31 lines, because that three-commit active-branch suffix consists of report/governance updates. The *tree-to-tree* diff is much broader: it reports source differences inherited from the divergent implementation histories, including deleted RC-only modules and migrations. Do not confuse the commit-suffix statistic with the total content difference.

## Migration and module inventory

RC tree has V1–V13, sequentially named. Active tree has V1–V9. V10–V13 are RC-only at the compared trees:

| Migration | RC scope | Main dependent implementation in RC |
|---|---|---|
| V10 `V10__resend_persistence_hardening.sql` | Durable OTP challenges, rate-limit buckets, email idempotency and Resend event records | `src/lib/email/*`, OTP endpoints, Resend webhook; PG-backed coordination |
| V11 `V11__phase21_commerce_orders_payments.sql` | Orders, line items, price snapshots, payments/attempts, webhook events, refunds/reconciliation/status history | `src/lib/commerce/*`, commerce pricing/payment/webhook routes |
| V12 `V12__phase23_operations_inventory_service.sql` | Dealer-user association, inventory, movements, service requests | Operations/RBAC/service-routing support |
| V13 `V13__phase26_transaction_integrity.sql` | Durable OTP grants, API idempotency, reservation/test-ride/service workflows, audit, notification outbox | `src/lib/operations/{idempotency,durable-workflows}.ts`, outbox and OTP services |

RC-only source paths verified via tree comparison include:

- Commerce/configuration: `src/lib/commerce/*`, `src/lib/configurator/*`, `/vehicles/configure`, configurator components, `src/app/api/commerce/*`.
- OTP/email/durable work: `src/lib/email/*`, `src/lib/auth/sms-otp-adapter.ts`, OTP and notification administration/webhook routes, `src/lib/operations/*`.
- Tests: configurator, commerce, operations/RBAC, OTP/customer journey, PG integration, transaction integrity, failure injection, Resend test files.

The referenced migrations and modules are recoverable from the local RC Git tree and source commits (`0e7fbcc` V10/email, `d9c9006` configurator, `4cd4e55` commerce/V11, `f09fecd` operations/V12, `0bbb9eb` transaction integrity/V13). No reconstruction from prose is necessary. Their compatibility with any target database has not been verified in this phase.

## API, commerce, reliability and security comparison

The Spring Java source, Spring test source, `backend/pom.xml`, `application.yml`, and `application-test.yml` have no tree diff between active HEAD and RC. The backend remains Spring Boot 3.4.3/Java 21, PostgreSQL driver managed through the Spring Boot parent, Flyway, JPA, H2 test profile. There is no separate Spring payment controller in either compared tree; RC commerce entrypoints are Next route handlers.

RC-only APIs are Next handlers for `/api/commerce/pricing`, `/api/commerce/payments/initiate`, `/api/commerce/webhooks/payment`, Resend webhook, OTP send/verify, and admin email health/outbox process. RC `src/app/api/reservations/route.ts` and `/api/test-rides` require/validate OTP grants when configured and optionally use durable PostgreSQL workflows. Active HEAD forwards those flows to Spring and omits the grant-validation/direct-durable path. This is a **DIFFERENT_IMPLEMENTATION**, not proof that one path is safe for every deployment; the RC's direct-PG route depends on its env flags, migrations and DB configuration.

No backend auth/security implementation delta was found between these two tree tips: Spring security, identity, session, webhook, reservation and test-ride Java sources are identical. The PR1 security changes were already in their shared ancestry. The active suffix itself is documentation-only, so no new active-branch security fix is identified as absent from RC. Conversely, active tree differences reduce some assurance/configuration: `.env.example` sets `NEXT_PUBLIC_PROTOTYPE_MODE=true` and removes server-only integration key names; `.github/workflows/heroine-ci.yml` changes frontend test invocation to a broad glob and removes the explicit Node compilation/PG integration test step after applying SQL. This is workflow/config drift; it requires CI/security review before selecting a baseline.

Historical PR/CI evidence is not a current check run on either local ref. The inspected failed run `48282530814` was for `chore/heroine-ci-bootstrap@e7a2cb0…`, not these trees. Phase 46 reports cite checks at `06c45a1…`; they remain **HISTORICALLY_VERIFIED_ONLY** for this comparison.

## Changed-file summary and follow-up

The full diff includes removed media/artifacts, older phase documents, UI routes/components, configurator/commerce/email/operations modules, migrations, and tests; the path-level list is large, so the Phase 47.1 matrix and recovery report categorize it. Key behavior differences are detailed above. No files were modified by this report.

**Recommendation:** retain the active ref and RC ref as read-only evidence until an owner selects a baseline. Review the RC implementation and the active CI/environment drift as a set; do not cherry-pick or merge from this report.
