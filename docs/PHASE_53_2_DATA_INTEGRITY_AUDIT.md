# HEROINE-EV — Phase 53.2 Data Integrity Audit

**Date:** 22 December 2026

## Legacy `V6` Demo Dealer Seeds
`V6__create_dealer_and_crm_tables.sql` (lines 56–60) seeds 4 non-Odisha demo rows:
- `66666666-6666-6666-6666-666666666601` (`indiranagar`, Bengaluru)
- `66666666-6666-6666-6666-666666666602` (`koramangala`, Bengaluru)
- `66666666-6666-6666-6666-666666666603` (`bandra-west`, Mumbai)
- `66666666-6666-6666-6666-666666666604` (`connaught-place`, Delhi)

## Foreign-Key References to `dealers(id)` (from `V7`–`V12`)
| Table | Migration | `ON DELETE` Behavior |
| --- | --- | --- |
| `test_ride_bookings.dealer_id` | `V7` | `NO ACTION` (blocks delete if referenced) |
| `crm_leads.dealer_id` | `V8` | `SET NULL` |
| `reservations.dealer_id` | `V8` | `SET NULL` |
| `vehicle_orders.dealer_id` | `V11` | `SET NULL` |
| `service_requests.dealer_id` | `V12` | `SET NULL` |
| `dealer_users.dealer_id` | `V12` | **`CASCADE`** (deletes user-dealer links) |
| `inventory.dealer_id` | `V12` | **`CASCADE`** (deletes inventory rows) |
