# HEROINE-EV — FRONTEND-BACKEND INTEGRATION ARCHITECTURE

**Date:** 2026-12-01

## 1. Frontend API Client (`src/lib/api/`)
- `configuration.ts`: Reads `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8080/api/v1`). No private secrets are ever placed in `NEXT_PUBLIC_*`.
- `client.ts`: Typed `apiRequest<T>()` with `10s` `AbortController` timeout, `X-Request-ID` correlation header, safe JSON parsing, and standardized `ApiClientError` mapping.
- `endpoints/vehicles.ts`: `fetchVehicles()`, `fetchVehicleBySlug(slug)`.

## 2. Prototype-to-Production API Migration Inventory

| Current Next.js Prototype Route | Target Spring Boot Endpoint | Migration Horizon |
|---|---|---|
| Static `src/data/vehicles.ts` | `GET /api/v1/vehicles`, `GET /api/v1/vehicles/{slug}` | **Phase 14 (Backend Ready)** |
| `POST /api/test-rides` | `POST /api/v1/test-rides` | Phase 16 |
| `POST /api/reservations` | `POST /api/v1/reservations` | Phase 16 |
| `POST /api/service-bookings` | `POST /api/v1/service-bookings` | Phase 16 |
| `POST /api/warranty-claims` | `POST /api/v1/warranty-claims` | Phase 16 |
| `POST /api/roadside` | `POST /api/v1/roadside` | Phase 16 |
| `POST /api/support` | `POST /api/v1/support` | Phase 17 |
| `POST /api/careers` | `POST /api/v1/careers` | Phase 17 |
| `POST /api/newsletter` | `POST /api/v1/newsletter` | Phase 17 |
