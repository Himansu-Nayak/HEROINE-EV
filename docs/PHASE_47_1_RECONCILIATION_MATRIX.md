# Phase 47.1 — Reconciliation Matrix

Comparison is between active `feat/heroine-pr1-security-functional-remediation` @ `88c8f108…` and local `rc/heroine-p46-hardening` @ `06c45a1e…`. Labels describe tree evidence, not readiness.

| Component | Active branch | Phase 46 RC | Classification | Required action |
|---|---|---|---|---|
| Authentication | Spring registration/login/session/email verification/password recovery; OTP through prior backend notification flow | Same Spring backend plus Next OTP grant/service integration and durable grant storage | DIFFERENT_IMPLEMENTATION | Preserve Spring auth baseline; security-review OTP integration and map it to selected architecture |
| Authorization | Spring Security, method security, role/permission checks, admin boundaries | Same Spring source; additional Next operations RBAC utility | DIFFERENT_IMPLEMENTATION | Compare all route guards before selecting; do not treat frontend RBAC helper as backend authorization |
| Commerce | No commerce route, payment workflow or V11 schema | Order/payment/refund/reconciliation schema and typed commerce guards/routes | MISSING (active) | Review the entire payment contract and fail-closed behavior; requires owner/provider approval |
| Configurator | No configurable model workflow | Config engine, component suite and route; data derives from frontend static models | MISSING (active) | Review compatibility and pricing separately; preserve existing vehicle pages |
| Payment | No actual payment collection endpoint in active tree; reservation is non-payment hold | Payment-initiate and signed webhook routes, gateway adapter, V11 tables; docs say gateway unconfigured/fail-closed | RC_ONLY; NEEDS_OWNER_APPROVAL | Keep collection disabled; verify provider/KYC, signatures, idempotency and persistence before any activation |
| Booking | Spring reservation/test ride, transactional services and rate limiting | Same Spring service plus optional OTP and durable Next/PG paths, V13 idempotency/locks | DIFFERENT_IMPLEMENTATION | Select one system of record and prove duplicate/concurrent behavior on isolated PG |
| Database migrations | Flyway V1–V9; H2 test profile; Hibernate validate | V1–V13; same Flyway and H2 config | RC_ONLY (V10–V13) | Validate clean schema and upgrade path on isolated PostgreSQL; no production migration |
| Reliability | Spring notification worker/events, reservation expiry and DB transaction boundaries | Additional PostgreSQL outbox, durable OTP, idempotency and workflow locks | RC_ONLY | Review retry/claim/rollback and cross-process semantics; existing tests are not enough to prove PG behavior |
| Frontend | Public catalogue, static pricing, forms, account/admin flows | Same general experience plus configurator, OTP UI, richer motion/odisha and commerce | DIFFERENT_IMPLEMENTATION | Route-by-route regression review; RC has substantial UI differences/deleted paths in active |
| CI/CD | GitHub workflow exists; explicit phase26 PG test step removed; frontend test glob broadened | Workflow includes V1–V13 PG service, explicit phase26 PG test | DIFFERENT_IMPLEMENTATION | Restore trustworthy non-suppressed CI design only after target ref approved; inspect YAML semantics on CI |
| Example environment | prototype mode true; site/API vars | prototype mode false; server-only Resend/OTP/DB names documented blank | DIFFERENT_IMPLEMENTATION | Compare runtime fail-closed semantics; never copy secrets; set server configs through approved secret management |
| Commercial price | V3 Veloce ₹114,900; frontend ₹119,900 | Same mismatch; guard and RC calculator/payment paths use static frontend source | NEEDS_OWNER_APPROVAL | Owner must select ₹114,900, ₹119,900, or another signed-off value |
| PostgreSQL status | H2 suite passed; no local isolated PostgreSQL available | Historical Phase 46 PG17 pass is report evidence only; not reproduced now | BLOCKED | Isolated PG17 environment and explicit DB-safety proof required |

`IDENTICAL` is limited to Spring main/test source and Maven/profile configuration observed at the two tree tips; the broader module rows are not identical. No merge/recovery operation was performed.
