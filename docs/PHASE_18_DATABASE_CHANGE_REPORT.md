# HEROINE-EV — Phase 18 Database Change Report

**Date:** 2026-12-01  
**Migration:** `backend/src/main/resources/db/migration/V8__phase18_crm_operations.sql`

## 1. Summary of Additive Schema Changes

1. `V1–V7` remain completely untouched and immutable.
2. `crm_leads`: added `assigned_to_user_id`, `dealer_id`, `interested_vehicle_slug`, `notes_count`, `last_activity_at`, and expanded `chk_crm_leads_status` to include `FOLLOW_UP` and `LOST`.
3. `crm_lead_notes`: created table for staff follow-up notes and activity timeline (`NOTE`, `CALL`, `EMAIL`, `STATUS_CHANGE`, `ASSIGNMENT`).
4. `reservations`: added `hold_expires_at`, `dealer_id`, and expanded `chk_reservations_status` to include `EXPIRED`.
5. `notification_events`: added `attempt_count`, `last_attempt_at`, `failure_reason`, and expanded `chk_notification_status` to include `PROCESSING` and `DELIVERED`.
6. `role_permissions`: granted `DEALER_ADMIN` `ADMIN_USER_READ` and `ADMIN_USER_UPDATE` idempotently.
