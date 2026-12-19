# Phase 47.2 — Security Reconciliation Report

**Status:** No active-branch-only application security fix was found; RC security and reliability additions are present on the recovery branch. This is not a full penetration test or production security acceptance.

## Branch and source comparison

- The active branch has three commits after common ancestor `13694476…`; those commits change documentation only.
- No active-only Java/Spring source, test, Flyway migration, frontend source, dependency manifest, or workflow implementation was found after the common ancestor.
- Spring Security source and backend security tests are unchanged between active and RC tips; both inherit the same shared implementation.
- Recovery branch starts at the RC commit and contains its additions. No security-control file was copied, weakened or modified during this phase.
- The active branch remains intact with its Phase 44–46 reports; the recovery branch does not replace that ref.

## Verified controls in the RC tree

- Backend Spring Security/session and role checks remain in the shared Java implementation. Backend security integration tests passed on both H2 and PostgreSQL (36 backend tests total per run).
- The RC adds OTP send/verify paths, durable OTP grants, rate-limit persistence, workflow idempotency and audit/outbox storage. Its PostgreSQL integration test passed for single-use/replay handling, concurrent reservations, idempotency and outbox locking.
- Payment webhook code verifies Razorpay HMAC signatures and Cashfree timestamped signatures before recording events; V11 enforces unique `(provider, event_id)`. Unit tests cover signature/replay behavior, but the route-to-PostgreSQL callback path was not integration-tested here.
- RC sample environment sets `NEXT_PUBLIC_PROTOTYPE_MODE=false` and documents blank server-only configuration names. No `.env` values or real credentials were read, copied or emitted.
- RC CI includes a dedicated PostgreSQL 17 integration job and an aggregate gate. CI was inspected, not run on GitHub.

## Material limitations

1. **Payment remains disabled.** `src/lib/commerce/gateway-adapter.ts` returns a not-configured result even when a provider is detected, pending sandbox API activation. No payment was initiated.
2. **Webhook processing is incomplete for settlement.** `src/app/api/commerce/webhooks/payment/route.ts` verifies and records webhook events but the inspected handler does not update `payments` or order state. Event persistence is not proof of payment reconciliation.
3. **Payment concurrency is not verified.** The V11 schema has a unique idempotency key and unique provider event identity, but no dedicated concurrent payment attempt/settlement test was found. No provider sandbox credentials or approvals were used.
4. **Commercial authority is unresolved.** V3 seed has Veloce Urban at ₹1,14,900; frontend catalogue/detail has ₹1,19,900. The configurator/payment pricing path uses the frontend catalogue and the mismatch guard reports the difference. No owner-approved amount exists in the evidence reviewed.
5. **PostgreSQL environment parity is partial.** Tests ran against PostgreSQL 17.8 with `WIN1252` encoding. Production encoding, extensions, collation, role grants and connection settings were not inspected.
6. **Review depth.** This reconciliation establishes ancestry, changed files, selected controls and test evidence. It does not replace a route-by-route penetration test, secret scan on GitHub, current npm audit, or payment threat model.

## Required treatment

- Preserve fail-closed payment behavior until provider sandbox, merchant setup, owner policy and end-to-end settlement testing are approved.
- Do not treat webhook receipt as a successful payment or booking confirmation.
- Obtain written price approval before synchronizing catalogue, quotation, booking or payment amounts.
- Keep the RC branch isolated; require a reviewed follow-up for settlement state transitions, payment concurrency tests and populated V9-to-V13 migration rehearsal.
