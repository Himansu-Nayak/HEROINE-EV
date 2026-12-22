# HEROINE-EV — Phase 48.0 EV Domain Architecture

## Architectural direction

Continue the existing Next.js App Router frontend and Java/Spring Boot modular monolith. PostgreSQL remains the intended application persistence store through existing Spring Data JPA and Flyway. Keep domain rules in backend services, DTOs at API boundaries, and use the current authentication, authorization, audit, notification, and exception-handling foundations. Do not introduce microservices or a second identity system.

The existing frontend also contains server route handlers and direct PostgreSQL support for selected workflows. Before placing new domain logic in either tier, inspect current ownership and contracts. The target for operational catalogue/inventory writes should be a single authoritative backend service/API; avoid a new independent data path in Next route handlers.

## Bounded contexts and ownership

1. **Catalogue** — manufacturer, model, variant, versioned verified specifications, media/document references, publication state. Owner-configured facts only.
2. **Inventory** — physical vehicle identity, receipt/inspection, current custodian/location, allocation, reservation link, immutable stock movements, and lifecycle. This context owns VIN/chassis uniqueness and transition validation.
3. **Dealer network** — existing dealer identity plus branch/location, staff membership, approval and scope. Dealer account isolation is enforced in backend queries/services, not only the UI.
4. **CRM and test ride** — existing leads/customer linkage, assignment, contact history and follow-up; reuse existing test-ride records and consent/access controls.
5. **Order lifecycle** — keep reservation distinct from order/booking, payment, delivery and ownership; transitions are coordinated transactionally and audited.
6. **Payments/finance** — reuse V11/V13 and existing gateway interfaces; only verified server-side events change financial state. Finance partner/EMI data remain unavailable unless approved/configured.
7. **Service/warranty** — extend V12 service request foundations with workshop execution and policy-versioned claims only after domain owner approval.
8. **Vehicle connectivity** — provider-neutral device/telemetry contracts with data provenance, units, captured time and freshness. Until an approved device/provider exists, return unavailable/disconnected rather than synthetic live values.
9. **Charging network** — manual station records are explicitly distinguished from external live connector data.
10. **Reporting** — derive authorized metrics from persistent records, expose provenance/time window and empty/unavailable states.

## Phase 48.1 vertical slice proposal

Start with catalogue administration plus serial-numbered inventory receiving and availability. Keep scope narrow: read catalogue, create/update owner-verified model/variant metadata behind existing backend permissions, register physical vehicle identifiers, inspect/receive stock, audit movements, list/filter/paginate inventory. Do not couple this initial slice to payments, pricing approval, telemetry, dealer settlement, or delivery ownership.

Required invariants:

- One authoritative model and variant identity; do not duplicate `vehicles`/`vehicle_variants`.
- Unique VIN/chassis identifiers after normalization; unique optional motor/battery serial only when supplied and confirmed policy allows it.
- Explicit state transition service; no arbitrary status PATCH.
- Movement and current inventory update in one transaction.
- Lock or version-check the stock record for concurrent allocation/transfer.
- Store source/provenance for manually entered facts; no fake telemetry.
- Record actor, timestamp, prior/new state, source reference and reason in existing audit facilities or a designed append-only movement record.
- Do not reserve a physical unit already reserved/allocated/sold/delivered.

## Cross-cutting interaction model

```text
Next.js role-aware page
  → typed existing API client / backend proxy
  → Spring REST controller (authenticated DTO boundary)
  → service (authorization + validation + state transition + transaction)
  → repository (scoped queries + locking/version)
  → PostgreSQL through Flyway-managed schema
  → audit/movement event in the same transaction
```

Notification delivery is queued after the business transaction using the existing outbox when supported. An external provider failure must not silently undo or falsely confirm a state transition.

## Known architectural risks

- The repository has multiple frontend data representations, including a verified pricing abstraction alongside static product data. Veloce Urban remains ₹1,14,900 in the V3 backend seed and ₹1,19,900 in frontend data; neither is approved as the commercial source of truth.
- Backend inventory code is not visible despite V12 inventory tables. Schema and entities must be reconciled before extension.
- Current role definitions differ from the requested logical roles. Additive role mapping is required; replacing role codes risks existing assignments.
- The Phase47.3.1 test isolation incident remains unresolved. No schema-changing implementation should proceed until tests can prove ownership of a newly created disposable database and fail closed otherwise.
