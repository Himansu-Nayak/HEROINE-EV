# HEROINE-EV — Phase 53.2 V14 Forward Migration Proposal

**Date:** 22 December 2026
**Status:** **PROPOSAL ONLY — NOT CREATED OR APPLIED** (requires explicit owner approval, verified production backup, and live dependency query).

## Why Soft-Deactivation Is Recommended First
Because `dealer_users` and `inventory` use `ON DELETE CASCADE` and `test_ride_bookings` uses `NO ACTION`, a blind `DELETE` risks either failing or silently deleting child rows.

## Step 1 — Read-Only Production Pre-Check SQL (Owner-Run)
```sql
SELECT 'test_ride_bookings' AS tbl, COUNT(*) FROM test_ride_bookings WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'crm_leads', COUNT(*) FROM crm_leads WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'reservations', COUNT(*) FROM reservations WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'vehicle_orders', COUNT(*) FROM vehicle_orders WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666603',
  '66666666-6666-6666-6666-666666666602','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'service_requests', COUNT(*) FROM service_requests WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'dealer_users', COUNT(*) FROM dealer_users WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
)
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory WHERE dealer_id IN (
  '66666666-6666-6666-6666-666666666601','66666666-6666-6666-6666-666666666602',
  '66666666-6666-6666-6666-666666666603','66666666-6666-6666-6666-666666666604'
);
```

## Step 2 — Proposed `V14__deactivate_non_odisha_demo_dealers.sql` (Non-Destructive)
```sql
UPDATE dealers
SET is_active = FALSE,
    updated_at = CURRENT_TIMESTAMP
WHERE id IN (
    '66666666-6666-6666-6666-666666666601',
    '66666666-6666-6666-6666-666666666602',
    '66666666-6666-6666-6666-666666666603',
    '66666666-6666-6666-6666-666666666604'
)
  AND is_active = TRUE;
```

## Rollback / Recovery
- **Backup required first:** Verified `pg_dump` custom-format archive + SHA-256 checksum (per Phase 50.3 `backup-db.sh`).
- **Rollback of soft-deactivation:** Set `is_active = TRUE` for the 4 UUIDs (no child rows deleted).
- **Note:** `V1`–`V13` remain completely untouched; `V14` must only be added after owner approval.
