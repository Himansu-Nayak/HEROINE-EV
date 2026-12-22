# HEROINE-EV Phase 47 — Baseline Reconciliation

**Scope:** Phase 0 forensic baseline only. No application source, branches, remote refs, databases, or production systems were changed.

**Classification:** CONDITIONALLY VERIFIED. The active checkout is identified and frontend/H2 checks pass; PostgreSQL behavior and commercial authority remain unverified.

## 1. Verified checkout

| Item | Evidence |
|---|---|
| Repository | `C:/Users/himan/OneDrive/Desktop/Heroine-Ev` (`git rev-parse --show-toplevel`) |
| Active branch | `feat/heroine-pr1-security-functional-remediation` |
| HEAD | `88c8f108942901cf2eb48d28170a682ece0746a2` (`docs(phase46): add hardening, dependency, accessibility, performance, and traceability reports`) |
| Working tree | Clean at start and rechecked after local verification; no staged, unstaged, or untracked changes reported |
| Merge/rebase | No active merge or rebase indicated by Git status |
| Remote | `origin` is the public HEROINE-EV GitHub repository. Remote refs were queried read-only. |

The active branch is local-only in the observed public remote refs. Remote heads observed: `main` at `1dc8a694…`, `feat/heroineev-premium-experience` at `e6c7385…`, `feat/heroine-transaction-integrity-reliability` at `a667f3f…`, and `chore/heroine-ci-bootstrap` at `e7a2cb0…`. Do not infer that remote refs have been fetched or that the branch is published.

## 2. Phase 46 reference and lineage

The exact locally available hardened Phase 46 reference is branch `rc/heroine-p46-hardening`, commit `06c45a1e311e342ade3a6b3744984ca7a80723d1`. Its parent release reference is `rc/heroine-unified-release-candidate` at `94072ea63b16db256870587fe82406f0e76e7186`. No tag contains the hardened RC commit. The GitHub remote heads do not advertise either RC branch, so the Phase 46 reference is local evidence, not a currently published remote ref.

`HEAD` and the hardened RC share merge base `13694476dbf1addcae963823f998f1b4548b5fb7`. `git rev-list --left-right --count rc/heroine-p46-hardening...HEAD` returned `27 3`: 27 commits are unique to the RC side and 3 unique to the active documentation branch. The diff from the RC to HEAD is mostly governance/report changes, but also removes important source and test files. The Phase 46 baseline report itself says the governance branch was based on `887ec6c`, while the RC was separately built from the unified RC. Thus the report branch is not the hardened implementation branch.

Historical evidence on the RC branch: `docs/PHASE_46_REGRESSION_REPORT.md` identifies commit `06c45a1…` as its tested commit and records frontend typecheck/lint/build, 65 Node tests, PG17 V1–V13 integration, Maven tests, route E2E, and full-stack checks. `docs/PHASE_46_FINAL_ACCEPTANCE_REPORT.md` classifies it conditionally verified and lists remaining accessibility/performance and external-approval blockers. These are historical claims for that commit; they do not establish that those checks ran against current HEAD. No source-level re-run of the RC report is claimed here.

The CI run `48282530814` was independently inspected: it belongs to `chore/heroine-ci-bootstrap` at `e7a2cb0…` (PR #3), not this HEAD or the Phase 46 RC. The run concluded failure: security audit failed, later security steps were skipped, frontend E2E was cancelled, PostgreSQL and backend jobs were skipped. It is not a status check for current HEAD.

## 3. Missing implementation relative to Phase 46 RC

Active HEAD contains V1–V9 only. The Phase 46 RC contains a contiguous V1–V13 set. V10–V13 are present in the RC tree and absent from active HEAD:

| Migration | RC purpose, from filename/content | Active HEAD |
|---|---|---|
| V10 `V10__resend_persistence_hardening.sql` | PostgreSQL-backed OTP challenges, rate-limit buckets, email idempotency records, Resend webhook event persistence | Missing |
| V11 `V11__phase21_commerce_orders_payments.sql` | Orders, order items and price snapshots, payments/attempts, payment webhook events, refunds, status history, reconciliation records | Missing |
| V12 `V12__phase23_operations_inventory_service.sql` | Dealer-user association, dealer inventory, inventory movement and service requests | Missing |
| V13 `V13__phase26_transaction_integrity.sql` | OTP grants, API idempotency records, durable reservation/test-ride/service records, workflow audit, notification outbox | Missing |

The corresponding code is not merely described in historical documents. It exists in the local RC tree and in historical commits (`0e7fbcc` for V10/email; `d9c9006` configurator; `4cd4e55` commerce/V11; `f09fecd` operations/V12; `0bbb9eb` transaction integrity/V13). Active HEAD is missing the RC paths:

- `src/lib/configurator/{engine.ts,types.ts}` and the configurator component/routes.
- `src/lib/commerce/{pricing-authority.ts,gateway-adapter.ts,reconciliation.ts,state-machine.ts}` and `src/app/api/commerce/{pricing,payments/initiate,webhooks/payment}`.
- `src/lib/operations/{idempotency.ts,durable-workflows.ts,rbac.ts,service-routing.ts}`.
- `src/lib/email/*` durable Resend/outbox/OTP implementation, `src/lib/auth/sms-otp-adapter.ts`, notification/admin email health and outbox routes.
- `tests/phase20_configurator.test.mjs`, commerce, transaction-integrity, failure-injection, Resend, and PG integration suites.

These are verified as present in `rc/heroine-p46-hardening` and absent from HEAD by `git ls-tree` and `git diff --name-status`. Their presence on RC does not authorize transplanting them without review. Current HEAD still has backend reservation/test-ride and notification modules, but those are not substitutes for the missing V13 durable/idempotency and V10–V12 commerce/operations implementation.

## 4. Vehicle pricing trace and discrepancies

### Evidence in active HEAD

- `src/data/vehicles.ts:12,64,116` supplies static frontend model prices: Pulse S ₹139,900; Apex GT ₹159,900; Veloce Urban ₹119,900. Formatting is repeated at lines 13,65,117.
- `backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql:52–55` seeds backend `vehicles.base_price_inr`: Pulse S ₹139,900; Apex GT ₹159,900; Veloce Urban ₹114,900. Variant deltas are in lines 57–61; Veloce’s seed variant is ₹0 delta.
- `src/lib/pricing/authoritative-catalog.ts:15–24` explicitly names the V3 values `KNOWN_BACKEND_V3_BASE_PRICES_INR`, then repeats frontend values in `FRONTEND_STATIC_PRICES_INR`. Lines 28–59 reconcile and flag mismatch as `PENDING_OWNER_CONFIRMATION`, but this helper is a local catalog reconciliation, not the live booking or payment authority.
- `src/app/(consumer)/pricing/page.tsx:26,205` calculates its displayed effective price from the static `selectedModel.priceInr` less a selected subsidy and renders the frontend model price. It does not fetch the backend price in the inspected path.
- `src/components/vehicles/VehicleModelDetailClient.tsx:66,135` uses the static model `priceInr` and `emiMonthly` for model display.
- `src/lib/api/endpoints/vehicles.ts` fetches live vehicle DTOs, but observed consumer pricing/configuration paths above use static `VEHICLES`; backend catalog price is therefore not a universal display source.
- In active HEAD, `/api/reservations` forwards vehicle slug, colorway, customer, and consent to Spring (`src/app/api/reservations/route.ts`). The reservation DTO/service persists a non-payment `HELD` request and does not calculate or persist a payable amount. No commerce payment initiation/webhook route or V11 order/payment schema exists in HEAD.

### Values and meaning

| Model | Frontend display/config static | V3 backend seed | Difference | Finding |
|---|---:|---:|---:|---|
| Pulse S | ₹139,900 | ₹139,900 | ₹0 | Values match; commercial approval is not established by matching code. |
| Apex GT | ₹159,900 | ₹159,900 | ₹0 | Values match; commercial approval is not established by matching code. |
| Veloce Urban | ₹119,900 | ₹114,900 | Frontend is ₹5,000 higher | Confirmed discrepancy. Intended approved price is unknown. |

### Phase 46 RC pricing flow (reference only)

The RC adds a configurator, but its values originate from the same static `src/data/vehicles.ts`; `src/lib/configurator/engine.ts:31–46,191–224` copies the model/variant price, sums only accessories whose `priceVerified` is true, and exposes `verifiedSubtotalInr`. `src/data/ecosystem.ts:15–72` marks all five accessory values as zero and “Price to be announced”; the engine treats those as unverified and requires quotation.

`src/lib/commerce/pricing-authority.ts:32–96` creates line items and computes `totalPayableInr` as the verified subtotal only when no accessory quotation is required. It leaves tax, delivery, and deposit as `null`; this subtotal is not a fully loaded on-road total. `src/app/api/commerce/pricing/route.ts` invokes this calculation. `src/app/api/commerce/payments/initiate/route.ts:19–46` blocks incomplete quotation pricing and unconfigured gateway, and if permitted passes computed `totalPayableInr` to gateway adapter. V11 has `amount_inr` payment/refund records, but V11 does not resolve the Veloce source mismatch. The RC reservation route stores/returns `verifiedBasePriceInr` and `quotationRequired`, not a tax-inclusive customer payment amount. The gateway was documented as fail-closed and not configured; no live payment was verified.

**Source-of-truth conclusion:** No single approved, end-to-end commercial pricing authority is established. V3 is labelled the backend baseline in the frontend audit helper; the RC payment calculation nevertheless derives vehicle price from frontend static data and does not query backend V3 for each payment calculation. The current business owner decision register says the Veloce price is unresolved. Do not select either value as intended price and do not collect payment against it until owner approval and a consistent authoritative path are established.

## 5. H2 versus PostgreSQL verification

The frontend checks executed against active HEAD:

| Command | Result |
|---|---|
| `npm.cmd run typecheck -- --incremental false` | Exit 0 |
| `npm.cmd run lint` | Exit 0; one warning from generated JaCoCo JavaScript under `backend/target/site/jacoco`, not application source |
| `node --test tests/*.test.mjs` | 16 passed, 0 failed, 0 skipped |

`npm run build` and route/browser E2E were not rerun: `.next` already existed and a build would overwrite that generated tree; the route E2E requires a built app and starts a local server. No claim is made for those checks on HEAD.

Backend `mvn test -B -q` was executed from a temporary copy of the backend, excluding the repository’s existing `target` directory, after the offline Maven attempt found an uncached Spring Boot parent. Test logs and Surefire reports show the `test` profile and in-memory `jdbc:h2:mem:heroine_test`; 36 tests across 13 suites passed with 0 failures/errors/skips. This verifies the active backend test suite with H2 only.

PostgreSQL reproduction is **BLOCKED LOCALLY / NOT VERIFIED**. `docker info` could not connect to the Docker engine, and neither `psql` nor `pg_isready` is installed. The CI workflow defines an ephemeral PostgreSQL 17 service and migration job, but the active local-only branch has no remote CI run, and the observed public run was for a different branch/commit. The active HEAD also lacks V10–V13 and the PG integration test found on the RC. Do not treat H2 compatibility-mode tests as PostgreSQL verification. A safe reproduction needs an isolated PostgreSQL 17 instance and the exact target ref’s migrations/tests; do not use `.env` or any configured/unknown database.

## 6. Risks and dependencies

1. **High — release/source mismatch:** Active branch omits migration and source changes present in the documented hardened RC; future work on HEAD may unknowingly build on the older PR1 application. The RC source must be reviewed before adopting it.
2. **High — unresolved pricing:** Veloce is ₹114,900 in V3 and ₹119,900 in frontend data/configurator; the owner decision remains open. No payable total in active HEAD; RC payment is fail-closed but uses static values and incomplete accessory pricing blocks payment.
3. **High — PostgreSQL unverified:** local Docker daemon unavailable, no local PostgreSQL client; H2 does not establish PostgreSQL migration/locking semantics.
4. **Medium — unverified Phase 46 claims:** Phase 46 evidence applies to commit `06c45a1…`, not current HEAD. Build/browser/accessibility/performance findings have not been independently repeated here.
5. **Owner/external dependency:** Approved Veloce/accessory prices, gateway/KYC, email/SMS/WhatsApp configuration and staging approvals remain listed open in `docs/OWNER_DECISIONS_REQUIRED.md` and Phase 46 owner register.

## 7. Recommended safe reconciliation strategy

1. Keep the current branch and working tree untouched until an owner approves the target baseline.
2. Treat `rc/heroine-p46-hardening` (`06c45a1…`) as the code reference for review, not as automatically approved HEAD. Review its 27 RC-only commits and the three active-branch-only commits, especially API/security changes, before choosing a development base.
3. Obtain an explicit owner decision on the Veloce price and five accessory quotation policy. Until then preserve quotation-only/fail-closed payment behavior; do not infer a correct price from either source.
4. Verify the selected ref in a clean isolated workspace and isolated PostgreSQL 17 database; apply the complete migration sequence there and execute its PG integration tests. No configured or production DB should be used.
5. Only after approval, create a reviewed reconciliation plan for the selected base. Do not merge/cherry-pick or switch branches as part of this report.

## 8. Final status

Baseline identity and branch relationship: **VERIFIED**. V10–V13 and related missing-source comparison: **VERIFIED**. Veloce price mismatch: **VERIFIED; intended value OWNER_DECISION_REQUIRED**. Frontend checks: **VERIFIED for active HEAD**. Backend: **VERIFIED with H2 only**. PostgreSQL: **BLOCKED / NOT_VERIFIED**. Phase 46 RC checks: **HISTORICALLY_VERIFIED_ONLY**. Production: **not accessed or changed**.
