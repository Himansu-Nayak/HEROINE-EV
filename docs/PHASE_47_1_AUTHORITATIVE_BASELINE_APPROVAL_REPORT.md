# HEROINE-EV — Phase 47.1 Authoritative Baseline Approval Report

**Final status: CONDITIONALLY VERIFIED; NEEDS OWNER APPROVAL.** This investigation identifies two local implementation lineages; it does not make one authoritative by fiat.

## 1. Current active baseline

- Repository: `C:/Users/himan/OneDrive/Desktop/Heroine-Ev`
- Branch: `feat/heroine-pr1-security-functional-remediation`
- Commit: `88c8f108942901cf2eb48d28170a682ece0746a2`
- At start, the only untracked file was the Phase 47 reconciliation report created in the prior phase. No source changes were present. This phase did not switch branches or modify application code.

## 2. Phase 46 RC provenance

`rc/heroine-p46-hardening` exists locally at `06c45a1e311e342ade3a6b3744984ca7a80723d1`, with intact commit, parent, and tree objects. Its parent is `a7e0fa4…`; unified RC `94072ea…` and shared merge base `1369447…` resolve. Git connectivity check completed without missing-object errors. RC and active differ by 27 vs 3 commits from the merge base. The public remote refs previously queried did not include either RC or active branch. Phase 46 reports document checks against the exact RC SHA, but are **HISTORICALLY_VERIFIED_ONLY**, not rerun in this phase.

## 3. Reconciliation matrix and missing implementation

See [PHASE_47_1_RECONCILIATION_MATRIX.md](PHASE_47_1_RECONCILIATION_MATRIX.md). In brief, both trees share Spring backend auth/security modules, but active lacks RC V10–V13, the configurator, Next commerce/payment routes, Resend/OTP persistence, operations/idempotency/outbox, and corresponding automated tests. Active reservation/test ride use the Spring proxy path; RC adds optional OTP grants and durable PostgreSQL paths. The RC migration/test tree is locally recoverable; it was not restored.

The active workflow removes the explicit `phase26_postgres_integration.test.mjs` invocation after applying database migrations. Active `.env.example` enables prototype mode and omits server-only integration variable documentation found in RC. The PR1-era Spring security changes are in shared history; no backend auth/security file delta was found between the tree tips. These findings require CI and application security review before baseline approval.

## 4. Pricing and decision

Veloce Urban is ₹114,900 in V3 seed and ₹119,900 in frontend static model data. RC config and payment calculations derive from frontend data; the Veloce mismatch guard is not the payment calculator's source of truth. RC tax, delivery and deposit values are null; accessories are quotation-only; payment is fail-closed when provider/pricing is incomplete. Active reservation is a non-payment hold and carries no payable amount. No approved source or signed price sheet was established.

**Owner decision required:** approve ₹114,900, ₹119,900, or another supported amount. Keep the decision unresolved until written evidence. No value was altered. See [PHASE_47_1_PRICING_SOURCE_OF_TRUTH.md](PHASE_47_1_PRICING_SOURCE_OF_TRUTH.md).

## 5. PostgreSQL readiness

Active H2 suite evidence: 36/36 passed, H2 test profile in a temporary backend copy. This is not PG verification. Local Docker daemon is unavailable, and `psql`/`pg_isready` are absent. RC V10–V13 PG-specific SQL and PG integration tests have not been executed in this phase. A safe plan using a disposable PostgreSQL 17 database is in [PHASE_47_1_POSTGRESQL_VERIFICATION_PLAN.md](PHASE_47_1_POSTGRESQL_VERIFICATION_PLAN.md). No production/unknown database was accessed.

## 6. Recovery recommendation

Recommend **Option A for review only**: use the local Phase 46 RC as a candidate review baseline, then selectively reconcile active branch changes after the owner approves a target ref. Do not automatically merge or cherry-pick. Detailed tradeoffs and gates are in [PHASE_47_1_BASELINE_RECOVERY_RECOMMENDATION.md](PHASE_47_1_BASELINE_RECOVERY_RECOMMENDATION.md).

## 7. Verification and limitations

- Frontend evidence from the prior Phase 47 audit: typecheck exit 0; 16 node tests passed; lint exit 0 with a warning from generated JaCoCo content. No build/E2E rerun due existing `.next` output.
- Backend evidence from prior Phase 47 audit: 36 H2 tests passed in isolated temporary copy.
- Git ancestry and comparison rechecked read-only; `git fsck --connectivity-only` exit 0.
- No PostgreSQL, RC test suite, payment sandbox, external email/SMS provider, or browser production journey was run in this subphase.
- No code, migrations, business prices, branch refs, production systems, or database were modified.

## 8. Files created

1. `docs/PHASE_47_1_RC_PROVENANCE_REPORT.md`
2. `docs/PHASE_47_1_RECONCILIATION_MATRIX.md`
3. `docs/PHASE_47_1_PRICING_SOURCE_OF_TRUTH.md`
4. `docs/PHASE_47_1_POSTGRESQL_VERIFICATION_PLAN.md`
5. `docs/PHASE_47_1_BASELINE_RECOVERY_RECOMMENDATION.md`
6. `docs/PHASE_47_1_AUTHORITATIVE_BASELINE_APPROVAL_REPORT.md`

Prior `docs/PHASE_47_BASELINE_RECONCILIATION_REPORT.md` was preserved and not overwritten.

## 9. Approvals needed before baseline recovery

- Owner selects and authorizes the authoritative baseline/ref and recovery option.
- Product/Finance owner confirms Veloce Urban price and accessory pricing/quotation policy.
- Payment owner approves provider/KYC and policy before any payment activation.
- Infrastructure owner provides a verified isolated PostgreSQL 17 test environment; no production connection.
- Repository owner authorizes any branch creation, ref changes, merge/cherry-pick, push, or deployment separately.

## 10. Git state after investigation

Active branch and HEAD remain unchanged. Application code, migrations, CI, dependency manifests and prices are unchanged. New untracked files are only the six reports listed above, in addition to the preserved Phase 47 report from the prior task. Final `git diff --check` and report review are required before concluding.

**Stop condition:** investigation complete. No baseline recovery or feature implementation is authorized or performed here.
