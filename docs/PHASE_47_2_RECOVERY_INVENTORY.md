# Phase 47.2 — Controlled Recovery Inventory

**Status:** CONDITIONALLY VERIFIED
**Scope:** Baseline recovery and verification only. No EV management features were implemented.

## Recovery checkpoint

| Reference | Verified value |
|---|---|
| Repository | `C:/Users/himan/OneDrive/Desktop/Heroine-Ev` |
| Original active branch | `feat/heroine-pr1-security-functional-remediation` |
| Original active commit | `88c8f108942901cf2eb48d28170a682ece0746a2` |
| RC branch | `rc/heroine-p46-hardening` |
| RC commit and parent | `06c45a1e311e342ade3a6b3744984ca7a80723d1`, parent `a7e0fa4c99faeea9fda11df0f7ab245e8c0ac2e0` |
| Common ancestor | `13694476dbf1addcae963823f998f1b4548b5fb7` |
| Recovery branch | `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1` |

Before branch creation, tracked diff was empty. Seven untracked Phase 47/47.1 reports were present and preserved. The new branch was created from the verified RC; the original active branch ref was not moved. After verification, application and migration diffs from the recovery branch baseline remain empty. This report is a recovery checkpoint record, not a commit.

## Git comparison

`git rev-list --left-right --count rc/heroine-p46-hardening...feat/heroine-pr1-security-functional-remediation` reports 27 RC-only commits and 3 active-only commits from the shared ancestry. The three active-only commits are documentation commits for Phases 44–46. `git diff --name-status 13694476...feat/heroine-pr1-security-functional-remediation -- ':!docs/**'` produced no paths: no application, migration, dependency, or CI implementation is unique to the active-branch suffix. The security and reservation implementation at the common base is therefore already present in the RC tree.

Active-only Phase 44–46 reports and edits to documentation remain on the untouched active branch. They were not copied over RC documentation because they describe a different tip and some replace RC-era historical reports. The Phase 47.1 evidence in this worktree remains untracked and preserved.

## Component reconciliation matrix

| Component | Active branch at `88c8f10` | RC / recovery branch at `06c45a1` | Classification and decision |
|---|---|---|---|
| Authentication and authorization | Spring Security, session, OTP, registration and account implementation at common ancestry | Same Spring backend plus Next OTP integration and operations RBAC helper | DIFFERENT_IMPLEMENTATION; no active-only source fix identified. Keep backend authorization as the security boundary. |
| Commerce | No V11 commerce tables or Next commerce endpoints | V11 order/payment/refund/reconciliation schema, pricing route, payment-init route, webhook route, commerce state and gateway modules | RC_ONLY; restored by selecting the RC tree. Provider remains fail-closed. |
| Configurator | No configurator route or engine | Vehicle configuration route, typed engine, accessory/color components and summary | RC_ONLY; present on recovery branch and covered by static tests/build. |
| Reservation and test ride | Spring-backed flows | Same Spring service plus optional OTP/durable PostgreSQL paths | DIFFERENT_IMPLEMENTATION; RC route additions coexist with the Spring source of record. PostgreSQL concurrency tests passed. |
| Database | V1–V9 | V1–V13 | RC_ONLY for V10–V13; full clean PostgreSQL sequence verified. |
| Reliability | Spring transactions and existing expiry/notification paths | Additional durable OTP, idempotency records, locked workflow transitions, outbox | RC_ONLY; PG-specific integration test passed for covered operations. |
| CI | Active workflow changes include broader test selection but omit the dedicated RC PostgreSQL integration invocation | RC workflow has a PostgreSQL 17 job, separate backend/frontend/security jobs, pinned action SHAs and an aggregate acceptance gate | DIFFERENT_IMPLEMENTATION; RC contains the explicit PG gate; GitHub Actions itself was not run in this investigation. |
| Runtime examples | Active example enables prototype mode and omits some server-only variable names | RC example sets prototype mode false and documents server-only configuration names with blank values | DIFFERENT_IMPLEMENTATION; no secrets were copied or set. |
| Commercial data | Veloce Urban `₹1,14,900` in V3 and `₹1,19,900` in frontend | Same two values; RC calculator uses frontend catalogue values and flags the mismatch | NEEDS_OWNER_APPROVAL; no price changed or approved here. |

## File-level implementation inventory

The following paths differ between the two tips and provide the functional delta from active to RC. They already exist on the recovery branch because it starts at the RC commit; this phase did not copy or rewrite them.

### Database and backend

- `backend/src/main/resources/db/migration/V10__resend_persistence_hardening.sql`
- `backend/src/main/resources/db/migration/V11__phase21_commerce_orders_payments.sql`
- `backend/src/main/resources/db/migration/V12__phase23_operations_inventory_service.sql`
- `backend/src/main/resources/db/migration/V13__phase26_transaction_integrity.sql`
- `backend/Dockerfile` (health check change)
- No differences were found in `backend/src/main/java/`, backend tests, `backend/pom.xml`, `application.yml`, or `application-test.yml` between the active and RC tips.

### Runtime configuration, CI and dependencies

- `.env.example`
- `.github/workflows/heroine-ci.yml`
- `package.json`
- `package-lock.json`

### Frontend pages and API routes

- `src/app/(admin)/admin/reports/page.tsx`
- `src/app/(admin)/admin/reservations/page.tsx`
- `src/app/(admin)/admin/service/page.tsx`
- `src/app/(admin)/dealer/page.tsx`
- `src/app/(consumer)/accessories/page.tsx`
- `src/app/(consumer)/charging/calculator/page.tsx`
- `src/app/(consumer)/charging/coverage/page.tsx`
- `src/app/(consumer)/charging/locator/page.tsx`
- `src/app/(consumer)/charging/page.tsx`
- `src/app/(consumer)/ownership/service-centres/page.tsx`
- `src/app/(consumer)/page.tsx`
- `src/app/(consumer)/pricing/page.tsx`
- `src/app/(consumer)/reserve/page.tsx`
- `src/app/(consumer)/technology/page.tsx`
- `src/app/(consumer)/vehicles/compare/page.tsx`
- `src/app/(consumer)/vehicles/configure/page.tsx`
- `src/app/(consumer)/vehicles/pulse-s/page.tsx`
- `src/app/(dashboard)/account/bookings/page.tsx`
- `src/app/(dashboard)/account/login/page.tsx`
- `src/app/(dashboard)/account/page.tsx`
- `src/app/api/admin/email-health/route.ts`
- `src/app/api/admin/outbox/process/route.ts`
- `src/app/api/auth/otp/send/route.ts`
- `src/app/api/auth/otp/verify/route.ts`
- `src/app/api/commerce/payments/initiate/route.ts`
- `src/app/api/commerce/pricing/route.ts`
- `src/app/api/commerce/webhooks/payment/route.ts`
- `src/app/api/reservations/route.ts`
- `src/app/api/test-rides/route.ts`
- `src/app/api/webhooks/resend/route.ts`
- `src/app/globals.css`
- `src/app/layout.tsx`

### Components and product data

- `src/components/admin/AdminShell.tsx`
- `src/components/auth/UnifiedOtpPanel.tsx`
- `src/components/configurator/AccessoryStudio.tsx`
- `src/components/configurator/ColorStudio.tsx`
- `src/components/configurator/SmartConfigurationSummary.tsx`
- `src/components/configurator/VehicleConfiguratorClient.tsx`
- `src/components/layout/ConsumerFooter.tsx`
- `src/components/layout/ConsumerHeader.tsx`
- `src/components/layout/DashboardShell.tsx`
- `src/components/motion/EnergyPath.tsx`
- `src/components/motion/KineticReveal.tsx`
- `src/components/motion/MotionPauseControl.tsx`
- `src/components/motion/MotionProvider.tsx`
- `src/components/motion/MotionSignal.tsx`
- `src/components/motion/PrecisionAssembly.tsx`
- `src/components/motion/TelemetryCounter.tsx`
- `src/components/motion/TrajectoryLine.tsx`
- `src/components/sections/HomeInteractiveSections.tsx`
- `src/components/ui/Badge.tsx`
- `src/components/ui/MotionPrimitives.tsx`
- `src/components/vehicles/VehicleModelDetailClient.tsx`
- `src/data/navigation.ts`
- `src/data/odisha.ts`
- `src/lib/validation.ts`

### Commerce, configurator, email and operations libraries

- `src/lib/auth/sms-otp-adapter.ts`
- `src/lib/commerce/gateway-adapter.ts`
- `src/lib/commerce/pricing-authority.ts`
- `src/lib/commerce/reconciliation.ts`
- `src/lib/commerce/state-machine.ts`
- `src/lib/configurator/engine.ts`
- `src/lib/configurator/types.ts`
- `src/lib/email/email-config.ts`
- `src/lib/email/email-errors.ts`
- `src/lib/email/email-service.ts`
- `src/lib/email/email-store.ts`
- `src/lib/email/email-templates/index.ts`
- `src/lib/email/email-templates/layout.ts`
- `src/lib/email/email-types.ts`
- `src/lib/email/email-validators/index.ts`
- `src/lib/email/otp-service.ts`
- `src/lib/email/outbox-service.ts`
- `src/lib/email/payment-notifications.ts`
- `src/lib/email/pg-pool.ts`
- `src/lib/email/resend-client.ts`
- `src/lib/i18n/odisha-locales.ts`
- `src/lib/motion/motion-preferences.ts`
- `src/lib/motion/motion-tokens.ts`
- `src/lib/operations/durable-workflows.ts`
- `src/lib/operations/idempotency.ts`
- `src/lib/operations/rbac.ts`
- `src/lib/operations/service-routing.ts`

### Tests

- `tests/phase19_motion.test.mjs`
- `tests/phase20_configurator.test.mjs`
- `tests/phase21_commerce.test.mjs`
- `tests/phase23_operations_rbac.test.mjs`
- `tests/phase24_odisha_otp.test.mjs`
- `tests/phase25_customer_journey.test.mjs`
- `tests/phase26_postgres_integration.test.mjs`
- `tests/phase26_transaction_integrity.test.mjs`
- `tests/phase27_failure_injection.test.mjs`
- `tests/phase38_pricing_and_proxy.test.mjs`
- `tests/resend_email.test.mjs`

Non-runtime branch differences also include documentation and visual artifacts. They remain available on their original refs; this recovery did not remove or overwrite them.

## Known limits after inventory

- Veloce Urban price is unresolved; both stored values remain unchanged.
- Payment provider adapter does not initiate a live/sandbox payment; payment stays disabled.
- The payment webhook records verified events idempotently but does not update payment/order state in the inspected route.
- PostgreSQL tests cover migrations, JPA startup, reservation concurrency, durable OTP, idempotency and outbox locking. They do not establish payment-provider behavior or live payment reconciliation.
- No source implementation was reconciled by file copying: the only active-branch-only commits are documentation commits, and their implementation code is already common to both branches.
