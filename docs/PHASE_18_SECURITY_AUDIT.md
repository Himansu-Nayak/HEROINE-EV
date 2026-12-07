# HEROINE-EV — Phase 18 Security & RBAC Audit

**Date:** 2026-12-01  
**Scope:** Admin Dashboard, CRM Leads, Dealer Operations, Test Rides, Reservations, Notification Retries, Audit Trail

---

## 1. Role-Based Access Control Matrix

| Capability | CUSTOMER | DEALER_ADMIN | ADMIN |
| --- | --- | --- | --- |
| `/api/v1/admin/dashboard/summary` | `403 Forbidden` | Allowed | Allowed |
| `/api/v1/admin/leads/**` (read, assign, notes, status) | `403 Forbidden` | Allowed | Allowed |
| `/api/v1/admin/test-rides/**` | `403 Forbidden` | Allowed | Allowed |
| `/api/v1/admin/reservations/paged` & status | `403 Forbidden` | Allowed | Allowed |
| `POST /api/v1/admin/reservations/expire-overdue` | `403 Forbidden` | `403 Forbidden` | Allowed |
| `POST/PUT/PATCH /api/v1/admin/dealers/**` | `403 Forbidden` | `403 Forbidden` | Allowed |
| `/api/v1/admin/notifications/**` & `/retry` | `403 Forbidden` | `403 Forbidden` | Allowed |
| `/api/v1/admin/audit-logs/**` | `403 Forbidden` | `403 Forbidden` | Allowed |

All authorization checks are enforced server-side in `SecurityConfig.java` and `@PreAuthorize` annotations in `AdminBusinessController.java`. Unauthenticated requests return `401 Unauthorized`.

---

## 2. Audit Trail Integrity

- Every sensitive operational change (`CRM_LEAD_STATUS_UPDATED`, `CRM_LEAD_ASSIGNED`, `CRM_LEAD_NOTE_ADDED`, `DEALER_CREATED`, `DEALER_UPDATED`, `DEALER_ACTIVATED`, `DEALER_DEACTIVATED`, `TEST_RIDE_STATUS_UPDATED`, `RESERVATION_STATUS_UPDATED`, `RESERVATION_HOLD_EXPIRED`, `NOTIFICATION_RETRIED`) is persisted via `AuditService` into `audit_logs` with `actorId`, `action`, `entityType`, `entityId`, `requestId`, `summary`, and `createdAt`.
- `audit_logs` has no update or delete endpoints.
- No passwords, tokens, or secrets are logged.
