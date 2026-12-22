# PHASE 38 — ARCHITECTURE MAP

```
Next.js UI / App Router (/account/*, /reserve, /test-ride/book, /contact/inquiry, /admin/*)
  ├─► Direct API Client (src/lib/api/client.ts, credentials: include, X-Request-ID, X-Requested-With)
  └─► Next.js Proxy Routes (src/lib/api/backend-proxy.ts, 0 prototypeMode)
        │
        ▼
Spring Boot REST Controllers (/api/v1/*)
  ├── AuthController (/api/v1/auth/*)                → AuthService → UserRepository / AuthSessionRepository / TokenRepos
  ├── AccountController (/api/v1/account/*)          → AccountService → User / Customer / AuthSession
  ├── ReservationController (/api/v1/reservations)   → ReservationService (PESSIMISTIC_WRITE) → ReservationRepository
  ├── TestRideController (/api/v1/test-rides)        → TestRideService → TestRideRepository
  ├── InquiryController (/api/v1/inquiries)          → CrmService → CrmLeadRepository
  ├── AdminController (/api/v1/admin/*)              → @PreAuthorize ADMIN/SUPER_ADMIN → User / AuditLog
  └── NotificationWorker (@Scheduled)                → NotificationDispatcher → EmailNotificationProvider → SMTP
```
