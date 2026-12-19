# HEROINE-EV — Phase 48.0 Database Domain Model and Migration Strategy

**Status:** Design proposal only. No schema or migration changed in Phase 48.0.

## Existing schema to extend

Flyway V1–V13 are present. Relevant existing structures include:

- Identity/authorization/audit: `users`, `roles`, `permissions`, join tables, `audit_logs`, sessions/tokens.
- Customer/CRM: `customers`, `customer_addresses`, `crm_leads`, `crm_lead_notes`.
- Catalogue: `vehicles`, `vehicle_variants`, `vehicle_specifications` (V3).
- Dealer network: `dealers`, `dealer_users` (V6/V12).
- Test ride/reservation: `test_ride_bookings`, `reservations` (V7 and later extensions).
- Commerce: order/payment structures from V11; transaction/idempotency and webhook structures in later migrations.
- Operations: `vehicle_inventory`, `inventory_movements`, `service_requests` (V12).
- Notifications and transaction reliability: V9/V10/V13 structures.

Exact columns, constraints and ownership must be reviewed from migrations and Java mappings when a concrete migration is designed. This report intentionally does not copy credentials or runtime connection values.

## Proposed conceptual relationships

```text
Manufacturer 1 ── * VehicleModel 1 ── * Variant
                                   └── * SpecificationVersion
Variant 1 ── * PhysicalVehicle (VIN/chassis unique)
Dealer 1 ── * Branch 1 ── * InventoryCustody/Movement
PhysicalVehicle 1 ── * Reservation/Order/Delivery/Ownership events (separate lifecycle records)
Customer 1 ── * CRM Lead / TestRide / Reservation / Order / Ownership / Service
Ownership 1 ── * ServiceJob / WarrantyClaim
PhysicalVehicle 1 ── * DeviceAssociation ── * TelemetrySample (only if verified source exists)
```

These are logical boundaries, not a directive to create all tables. First determine whether V12 inventory already provides the correct physical vehicle aggregate. Avoid parallel representations such as a second `scooters` table beside an existing inventory vehicle row.

## Phase 48.1 schema decision gates

Before a migration is drafted:

1. Reconcile V12 columns, Java mappings and repository/service absence/presence.
2. Decide whether existing `vehicles` is the model catalogue and whether a manufacturer table is needed; do not add a redundant model table without a demonstrated gap.
3. Define canonical vehicle serial normalization and uniqueness requirements, including treatment of null/blank serials and historical rows.
4. Define inventory lifecycle transitions and audit/movement ownership.
5. Define dealer/branch tenancy and referential rules; existing dealer ID relationships must be preserved.
6. Identify backfill needs and compatibility with existing records. Do not infer/fabricate VIN or inventory rows.
7. Specify indexes from actual filter/sort/query patterns and foreign keys for every durable relation.
8. Define rollback/recovery as forward corrective migration rather than editing applied migration content.
9. Validate the migration on a newly provisioned, uniquely named, disposable PostgreSQL instance only.

If a new schema is required, use the next unused Flyway version after verifying branch history and migration checksum rules. Do not assume version V14 without checking at implementation time. Never mutate existing V1–V13 files.

## Integrity strategy

- Database unique constraints for canonical identifiers and stable public references.
- Foreign keys for durable relationships; nullable only for genuinely optional source data.
- Explicit checks for supported status values where compatible with existing transition model.
- `NUMERIC`/decimal for future monetary amounts, never binary floating-point.
- UTC instants for event times, with explicit business timezone at presentation boundaries.
- Optimistic versioning or row locking for vehicle movement/allocation; conflict response on stale writes.
- Append-only stock movement and financial/audit evidence; current status is a transactional projection.
- Paginated queries and indexes driven by admin list/filter access patterns.

## Non-goals for initial schema slice

No fabricated vehicle data, production backfill, price normalization, telemetry samples, GPS positions, charging sessions, dealer targets, sales/revenue aggregates, payment activation, or financial partner records. These require verified data or owner decisions.
