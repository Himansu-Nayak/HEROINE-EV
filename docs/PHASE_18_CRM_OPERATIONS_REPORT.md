# HEROINE-EV — Phase 18 CRM Operations Report

**Date:** 2026-12-01

## 1. API Mappings

| Admin Route | Client Function (`src/lib/api/endpoints/admin.ts`) | Backend Endpoint |
| --- | --- | --- |
| `/admin/dashboard` | `fetchAdminDashboardSummary()` | `GET /api/v1/admin/dashboard/summary` |
| `/admin/crm/leads` | `fetchAdminLeadsPaged()` | `GET /api/v1/admin/leads/paged` |
| `/admin/crm/leads/[id]` | `fetchAdminLeadDetail()`, `updateAdminLeadStatus()`, `assignAdminLead()`, `addAdminLeadNote()` | `GET /api/v1/admin/leads/{id}`, `PATCH .../status`, `PATCH .../assign`, `POST .../notes` |
| `/admin/dealers` | `fetchAdminDealers()`, `createAdminDealer()`, `updateAdminDealerStatus()` | `GET /api/v1/admin/dealers`, `POST /api/v1/admin/dealers`, `PATCH .../status` |
| `/admin/dealers/[id]` | `fetchAdminDealerById()`, `updateAdminDealer()` | `GET /api/v1/admin/dealers/{id}`, `PUT /api/v1/admin/dealers/{id}` |
| `/admin/test-rides` | `fetchAdminTestRidesPaged()`, `updateAdminTestRideStatus()` | `GET /api/v1/admin/test-rides/paged`, `PATCH .../status` |
| `/admin/reservations` | `fetchAdminReservationsPaged()`, `updateAdminReservationStatus()`, `expireOverdueReservations()` | `GET /api/v1/admin/reservations/paged`, `PATCH .../status`, `POST .../expire-overdue` |
| `/admin/notifications` | `fetchAdminNotificationsPaged()`, `retryAdminNotification()` | `GET /api/v1/admin/notifications/paged`, `POST .../retry` |
| `/admin/reports` | `fetchAdminAuditLogs()` | `GET /api/v1/admin/audit-logs/paged` |

## 2. Reservation & Notification Integrity

- `HELD` reservations are non-payment holds with a 72-hour `holdExpiresAt` timestamp and are never treated as paid purchases.
- `notification_events` remain `PENDING` until an external provider confirms delivery; `retry` safely increments `attemptCount` and records `lastAttemptAt` without fabricating `DELIVERED`.
