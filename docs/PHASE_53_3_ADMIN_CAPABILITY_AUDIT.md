# HEROINE-EV — Phase 53.3 Admin Capability Audit

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline Commit:** `f70ea11`

| Feature | Frontend | Backend | Database | Authorization | Status |
| --- | --- | --- | --- | --- | --- |
| Users | `/admin/users` | `AdminController` | `users`, `auth_sessions` | `ADMIN`/`SUPER_ADMIN` | **PARTIALLY VERIFIED** |
| Customers | Via `/admin/users` & CRM | `AccountController` | `customers` | Role-gated | **PARTIALLY VERIFIED** |
| Dealers | `/admin/dealers`, `[id]` | `AdminBusinessController` | `dealers` | `ADMIN`/`DEALER_ADMIN` | **VERIFIED** |
| Vehicles | Not built | Public read only (`VehicleController`) | `vehicles`, `vehicle_variants` | — | **NOT IMPLEMENTED** |
| Inventory | Not built | No Java controller/service | `inventory` (`V12`) | — | **NOT IMPLEMENTED** |
| Bookings / Test Rides | `/admin/test-rides` (**List + Calendar + Date Filter**, Phase 53.3) | `AdminBusinessController` | `test_ride_bookings` | `ADMIN`/`DEALER_ADMIN` | **VERIFIED** |
| Charging stations | Public discovery only | No admin Java entity/controller | None | — | **NOT IMPLEMENTED** |
| Enquiries | `/admin/crm/leads`, `[id]` | `AdminBusinessController` | `crm_leads` | `ADMIN`/`DEALER_ADMIN` | **VERIFIED** |
| Support | `/admin/service` | Operations API | `service_requests` | `ADMIN`/`DEALER_ADMIN` | **PARTIALLY VERIFIED** |
| Notifications | `/admin/notifications` | `AdminBusinessController` | `notification_events` | `ADMIN`/`DEALER_ADMIN` | **VERIFIED** |
| Audit logs | `/admin/reports` | `AdminController` | `audit_logs` | `ADMIN`/`SUPER_ADMIN` | **VERIFIED** |
| Configuration | `/admin/settings` (read-only RBAC matrix) | No mutation API | None | Read-only | **PARTIALLY VERIFIED** |
