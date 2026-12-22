# Phase 47.2 — Migration Recovery Report

**Status:** VERIFIED for clean PostgreSQL 17.8 initialization; existing-database production upgrade remains untested.
**Candidate tree:** `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`.

## Inventory

| Version | File | Domain |
|---|---|---|
| V1 | `V1__create_foundation_tables.sql` | Users, roles and foundation |
| V2 | `V2__create_customer_tables.sql` | Customer records |
| V3 | `V3__create_vehicle_catalog_tables.sql` | Vehicle catalogue and seed data |
| V4 | `V4__extend_identity_and_rbac.sql` | Identity/RBAC extensions |
| V5 | `V5__create_auth_tokens_and_sessions.sql` | Tokens and sessions |
| V6 | `V6__create_dealer_and_crm_tables.sql` | Dealer and CRM data |
| V7 | `V7__create_test_rides_and_reservations.sql` | Test rides and reservations |
| V8 | `V8__phase18_crm_operations.sql` | CRM operations |
| V9 | `V9__phase19_notification_infrastructure.sql` | Notification infrastructure |
| V10 | `V10__resend_persistence_hardening.sql` | Email idempotency, Resend webhook events, OTP challenges and distributed rate-limit buckets |
| V11 | `V11__phase21_commerce_orders_payments.sql` | Orders, price snapshots, payments, attempts, payment webhook events, refunds and reconciliation records |
| V12 | `V12__phase23_operations_inventory_service.sql` | Dealer user/inventory movement and service request operations |
| V13 | `V13__phase26_transaction_integrity.sql` | OTP grants, API idempotency, reservation holds, durable test rides/service tickets, audit history and notification outbox |

V1–V9 are byte-identical between the active and RC trees. V10–V13 exist in the RC only. All four original migration files were preserved unchanged on the recovery branch; no migration was edited in this phase.

## Checks and database evidence

- Runtime migration system: Flyway (`flyway-core` and `flyway-database-postgresql` in `backend/pom.xml`); Hibernate is configured with `ddl-auto: validate`.
- Flyway ran against a newly created, isolated PostgreSQL 17.8 database. It validated 13 migrations, applied all 13 from an empty schema through V13, and created 13 successful history rows with non-null checksums.
- A second isolated schema was populated by applying V1–V13 in numeric order using `psql`; it contained 46 public tables before the RC PostgreSQL integration test.
- Spring Boot/JPA connected to the Flyway database and passed Hibernate schema validation during the 36-test backend run.
- H2 backend run also passed 36/36. Flyway emitted a compatibility warning: local H2 2.3.232 is newer than the H2 2.2.224 version supported by the resolved Flyway release. H2 is secondary evidence only.
- PostgreSQL cluster encoding was `WIN1252`, inherited from the Windows `English_India.1252` locale used by `initdb`. This is a local environment limitation; UTF-8 production parity was not established.

## Integrity observations

- V11 defines unique payment reference and payment attempt idempotency constraints, and a unique `(provider, event_id)` payment webhook constraint. It also constrains payment status and links attempts/refunds to their parent records.
- V10 and V13 define durable idempotency and event/workflow records used by the RC TypeScript persistence layer.
- Reservation and vehicle repositories use pessimistic write locks in the Spring service. PostgreSQL backend concurrency tests passed; the RC PostgreSQL Node test also exercised concurrent reservation handling and outbox `SKIP LOCKED` claims.
- No `@Version` optimistic-lock mapping was found in the inspected backend source. The observed concurrency design is primarily pessimistic/database-constraint based.
- Flyway checksums were generated and validated for the new local database. There was no pre-existing Flyway history to compare against and no production schema was accessed.

## Unverified migration risks

- No upgrade was attempted on an existing V9 database containing representative existing customer/business rows. The clean-database Flyway path is verified; production-like V9-to-V13 data preservation is not.
- No migration was executed against production or a database with unknown provenance.
- No rollback migration exists in the inspected sequence. Recovery should use tested backups and forward fixes; do not manually delete Flyway history or edit applied migrations.
- Detailed operational backup/restore recovery is outside this phase.

**Conclusion:** V1–V13 are present and pass the clean PostgreSQL 17.8 Flyway/Hibernate gate. Treat an upgrade from existing populated V9 data as a separate pre-merge migration rehearsal before selecting the branch for deployment.
