# HEROINE-EV — Phase 52.1 Admin E2E Evidence

**Date:** 22 December 2026

## 1. Backend & UI Inventory

| Admin Module | Backend Endpoint / Guard | Frontend Route | Classification |
| --- | --- | --- | --- |
| Dashboard metrics (real DB counts) | `AdminBusinessController` (`ADMIN`, `DEALER_ADMIN`) | `/admin/dashboard` | **1. IMPLEMENTED AND VERIFIED** |
| CRM Leads & Notes | `AdminBusinessController` | `/admin/crm/leads`, `[id]` | **1. IMPLEMENTED AND VERIFIED** |
| Dealers CRUD | `AdminBusinessController` | `/admin/dealers`, `[id]` | **1. IMPLEMENTED AND VERIFIED** |
| Test Rides management | `AdminBusinessController` | `/admin/test-rides` | **1. IMPLEMENTED AND VERIFIED** |
| Reservations management | `AdminBusinessController` | `/admin/reservations` | **1. IMPLEMENTED AND VERIFIED** |
| Service & Warranty | Operations API | `/admin/service` | **2. IMPLEMENTED BUT NOT LIVE-VERIFIED** |
| Notification Outbox | `AdminBusinessController` | `/admin/notifications` | **1. IMPLEMENTED AND VERIFIED** |
| Audit Logs & Reports | `AdminController` (`ADMIN`, `SUPER_ADMIN` + `ADMIN_AUDIT_READ`) | `/admin/reports` | **1. IMPLEMENTED AND VERIFIED** |
| User Status & Session Revocation API | `AdminController` (`ADMIN`, `SUPER_ADMIN` + `ADMIN_USER_UPDATE`) | No dedicated UI | **3. PARTIALLY IMPLEMENTED** |
| Settings & RBAC Matrix | Static matrix + active session | `/admin/settings` | **3. PARTIALLY IMPLEMENTED** |
| Customer Directory UI | — | — | **5. NOT IMPLEMENTED** |
| Vehicle & Inventory CRUD UI | — | — | **5. NOT IMPLEMENTED** |
| Booking Calendar UI | — | — | **5. NOT IMPLEMENTED** |
| Charging Station Management UI | — | — | **5. NOT IMPLEMENTED** |
| Role / Permission Assignment UI | — | — | **5. NOT IMPLEMENTED** |
| Platform Configuration Editor UI | — | — | **5. NOT IMPLEMENTED** |

## 2. Security Verification
- Server-side `@PreAuthorize` and `SecurityConfig` enforce `hasAnyRole("ADMIN", "DEALER_ADMIN")` on `/api/v1/admin/**`.
- `AdminController` further restricts user listing, status updates, and audit logs to `ADMIN`/`SUPER_ADMIN` with granular authorities (`ADMIN_USER_READ`, `ADMIN_USER_UPDATE`, `ADMIN_AUDIT_READ`).
- Disabling or suspending a user in `AdminController.updateStatus` immediately revokes all active sessions (`sessionRepository.revokeAllForUser`).
