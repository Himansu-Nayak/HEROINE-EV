# HEROINE-EV — Phase 52.0 Admin Panel

**Date:** 21 December 2026

## 1. Security & Access Control

- All `/admin/**` frontend routes render inside `AdminShell.tsx`, which enforces staff role gating (`SUPER_ADMIN`, `ADMIN`, `OPERATIONS_MANAGER`, `SALES_MANAGER`, `DEALER_OWNER`, `DEALER_ADMIN`, `DEALER_MANAGER`, `DEALER_SALES_EXECUTIVE`, `SERVICE_MANAGER`, `SERVICE_ADVISOR`, `SUPPORT_AGENT`, `AUDITOR`).
- Backend authority is enforced server-side in `SecurityConfig.java`: `.requestMatchers("/api/v1/admin/**").hasAnyRole("ADMIN", "DEALER_ADMIN")`.
- Ordinary `CUSTOMER` sessions receive `403 FORBIDDEN` on administrative endpoints and UI.

## 2. Existing Operational Modules

| Module | Route | Data Source | Status |
| --- | --- | --- | --- |
| Operations Dashboard | `/admin/dashboard` | `fetchAdminDashboardSummary()` (PostgreSQL counts & recent audit logs) | Live API-backed |
| CRM Leads | `/admin/crm/leads`, `/admin/crm/leads/[id]` | Admin CRM API | Live API-backed |
| Dealers | `/admin/dealers`, `/admin/dealers/[id]` | Admin Dealer API | Live API-backed |
| Dealer Portal | `/dealer` | Dealer-scoped API | Live API-backed |
| Test Rides | `/admin/test-rides` | Admin Test Ride API (paginated, status transitions) | Live API-backed |
| Reservations | `/admin/reservations` | Admin Reservation API | Live API-backed |
| Service & Warranty | `/admin/service` | Operations API | Live API-backed |
| Notifications / Outbox | `/admin/notifications` | Notification Outbox API | Live API-backed |
| Reports & Audit Trail | `/admin/reports` | Audit Log API | Live API-backed |
| Settings & RBAC Matrix | `/admin/settings` | Active session + static RBAC matrix | Read-only |

## 3. Gaps Identified for Follow-On Work

The following admin modules requested in the full Phase 52.0 vision do **not** yet have dedicated CRUD screens:
- Customer directory & lifecycle management UI.
- Vehicle & inventory CRUD management UI.
- Visual booking calendar view (currently paginated table).
- Charging station data verification & management UI.
- User role / permission assignment mutation UI.
- Platform configuration editor UI.
