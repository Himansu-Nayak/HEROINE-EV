# HEROINE-EV — Phase 53.4 Backend Implementation

**Date:** 22 December 2026

- Added setters to `Vehicle.java` (never hard-deletes).
- Added `findAllByOrderByBasePriceInrAsc()` and `existsBySlugIgnoreCase()` to `VehicleRepository.java`.
- Added `AdminVehicleView`, `CreateVehicleRequest` (slug pattern + positive `@Min(1)` validation), `UpdateVehicleRequest`, and `UpdateVehicleStatusRequest` to `VehicleDtos.java`.
- Added `listAllForAdmin()`, `createVehicle()`, `updateVehicle()`, and `updateVehicleStatus()` to `VehicleService.java` with duplicate-slug `409 Conflict` guard and `AuditService` events (`ADMIN_VEHICLE_CREATED`, `ADMIN_VEHICLE_UPDATED`, `ADMIN_VEHICLE_STATUS_UPDATED`).
- Added `AdminVehicleController.java` (`/api/v1/admin/vehicles`) strictly gated by `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")`.
