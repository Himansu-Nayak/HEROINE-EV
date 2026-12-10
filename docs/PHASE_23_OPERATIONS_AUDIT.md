# HEROINE-EV — Phase 23: Operations Forensic Audit

**Branch:** `feat/heroine-operations-dealer-crm`  
**Base Commit:** `ed1e7b25c0dfa69542ee315738aa03c1f7ec3419`

## Existing Operations Inventory
- **Admin UI (`src/app/(admin)/admin/*`, `AdminShell.tsx`):**
  - `/admin/dashboard`, `/admin/crm/leads`, `/admin/crm/leads/[id]`, `/admin/dealers`, `/admin/dealers/[id]`, `/admin/test-rides`, `/admin/reservations`, `/admin/notifications`, `/admin/reports`, `/admin/settings`.
- **Spring Boot Backend (`backend/`):**
  - `AdminBusinessController`, `AdminController`, `DealerService`, `CrmService`, `ReservationService`, `TestRideService`, `AuditService`, `NotificationEventService`.
  - Flyway migrations `V1`–`V11` (`users`, `roles`, `permissions`, `dealers`, `crm_leads`, `test_ride_bookings`, `reservations`, `notification_events`, `audit_logs`, `vehicle_orders`, `payments`).
- **Gaps Identified for Phase 23:**
  1. No explicit enterprise RBAC role/permission policy module mapping `SUPER_ADMIN`, `DEALER_OWNER`, `SERVICE_MANAGER`, `AUDITOR`, etc. with dealer isolation helpers.
  2. No dedicated Dealer Portal workspace (`/dealer`) isolated from global admin controls.
  3. No unified Service & After-Sales Operations queue (`/admin/service`) for service bookings, warranty claims, roadside, and support.
  4. No `dealer_users`, `vehicle_inventory`, `inventory_movements`, or `service_requests` persistence tables (`V12`).
