# HEROINE-EV — HIGH-LEVEL DESIGN (HLD)

**Date:** 2026-12-01

## 1. Modular Monolith Domain Boundaries

| Module Package | Phase 14 Scope | Future Phase Scope |
|---|---|---|
| `com.heroine.ev.common` | Config, CORS, `ApiResponse`, `GlobalExceptionHandler`, `RequestIdFilter`, `AuditLog` foundation, Health | Rate limiting, security filters |
| `com.heroine.ev.identity` | `users`, `roles`, `permissions`, `user_roles`, `role_permissions` schema & JPA entities | Phase 15: OIDC/JWT, OTP, registration, RBAC enforcement |
| `com.heroine.ev.customer` | `customers`, `customer_addresses` schema, entities, repositories | Phase 15–16: Profile & garage endpoints |
| `com.heroine.ev.vehicle` | `vehicles`, `vehicle_variants`, `vehicle_specifications` schema, read-only catalog API (`/api/v1/vehicles`) | Phase 16: Dealer inventory & configurator pricing |
| `dealer`, `testride`, `reservation`, `payment`, `service`, `roadside`, `support`, `careers`, `marketing`, `notification` | Modeled in `DOMAIN_MODEL.md` & `ERD.md` | Phase 16+: Transactional domain implementation |

## 2. Core Data Flows & Transaction Boundaries

- **Catalog Read Flow:** Browser → Next.js (`src/lib/api/endpoints/vehicles.ts`) → `GET /api/v1/vehicles` → `VehicleService` (`@Transactional(readOnly = true)`) → `VehicleRepository` → PostgreSQL.
- **Health & Readiness Flow:** Probe → `GET /actuator/health` → Spring Boot DataSource + Flyway health indicators → `200 UP` (or `503 DOWN`).
- **Exception Boundary:** Any `MethodArgumentNotValidException`, `ResourceNotFoundException`, or `ConflictException` is intercepted by `GlobalExceptionHandler` and serialized into `ApiResponse` without stack traces or SQL leaks.
