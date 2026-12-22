# HEROINE-EV — Phase 48.0 API Contract Plan

Existing REST conventions are under `/api/v1`; use current `ApiResponse`, `ApiError`, validation, paging and exception handlers. Inspect actual DTOs and frontend proxy behavior before changing any endpoint.

## Existing contracts to reuse

| Capability | Existing route evidence | Phase 48 rule |
|---|---|---|
| Catalogue read | `GET /api/v1/vehicles`, `GET /api/v1/vehicles/{slug}` (`VehicleController`) | Keep response compatibility; add admin operations additively. |
| Dealer discovery | `GET /api/v1/dealers`, `GET /api/v1/dealers/{slug}` | Keep public discovery separate from authenticated dealer administration. |
| Admin leads/dealers/reservations | `AdminBusinessController` under `/api/v1/admin` | Reuse common admin scope/paging conventions after authorization review. |
| Reservation | `POST /api/v1/reservations`, account listing and admin management | Do not redefine a reservation as a sale or physical inventory unit. |
| Test rides | `POST /api/v1/test-rides`, pass lookup, account listing | Connect to CRM only with verified identity/consent behavior. |
| Identity/account | `/api/v1/auth/*`, `/api/v1/account/*` | No new authentication subsystem. |
| Commerce | Next.js route handlers for pricing/initiation/webhook; backend V11 commerce persistence exists | Keep gateway server-side and fail-closed; no client-confirmed payment. |

## Planned additive Phase 48.1 contracts (proposal, not implemented)

Use Spring controller/service/repository in a new or existing vehicle/operations package only after V12 mapping review. Candidate contract shapes:

- `GET /api/v1/admin/catalog/models` — authenticated, permission-filtered, paginated catalogue administration view.
- `POST /api/v1/admin/catalog/models` and `PATCH /api/v1/admin/catalog/models/{id}` — owner-approved verified catalogue facts only; DTO validation and audit.
- `GET /api/v1/admin/inventory/vehicles` — paginated/filterable, dealer/branch scoped list.
- `POST /api/v1/admin/inventory/vehicles` — receive/register an identified physical unit, idempotent request behavior where required, unique serial conflict response.
- `POST /api/v1/admin/inventory/vehicles/{id}/transitions` — explicit allowed transition command with reason and expected version; never arbitrary status assignment.
- `GET /api/v1/admin/inventory/movements` — authorized movement history with paging and scope.

These are candidates only. Confirm path consistency with existing Next API clients and backend role mapping before implementation. Do not create parallel routes in Next.js when backend can own business logic.

## Contract requirements

- Bean validation on request DTOs; response DTOs must not serialize JPA entities.
- Stable conflict responses for duplicate VIN/chassis, stale version, invalid transition, and inventory already held by another workflow.
- Server-side object/dealer scope, default deny.
- Audit actor/source and correlation/request ID on sensitive changes.
- Pagination with bounded page size; no unbounded inventory collection.
- Idempotency for externally retried create/transition operations where duplicate execution would mutate stock.
- No response with unverified spec/price represented as approved; distinguish unavailable/quotation-required.
- Error payloads must not reveal PII, secrets, SQL or stack traces.
