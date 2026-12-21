# HEROINE-EV — Phase 53.4 Vehicle Domain Audit

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline Commit:** `75be35a`

## Data Flows
- **Admin:** `PostgreSQL (vehicles) → VehicleRepository → VehicleService → AdminVehicleController (/api/v1/admin/vehicles) → /admin/vehicles`
- **Customer:** `PostgreSQL (vehicles, is_active = true) → VehicleRepository → VehicleService → VehicleController (/api/v1/vehicles) → Customer pages`

Existing `Vehicle`, `VehicleVariant`, and `VehicleSpecification` entities (`V3`) were reused directly with zero new Flyway migrations.
