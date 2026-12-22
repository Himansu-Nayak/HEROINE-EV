# PHASE 41 — DOMAIN STATE MACHINES

## 1. Reservations (`ReservationService.ALLOWED_TRANSITIONS`, fixed in Phase 41)
- `HELD` → `HELD`, `CONFIRMED`, `CANCELLED`, `EXPIRED`
- `CONFIRMED` → `CONFIRMED`, `CANCELLED`
- `CANCELLED` → `CANCELLED` (**terminal**: `CANCELLED -> CONFIRMED` throws `ConflictException` / `409`)
- `EXPIRED` → `EXPIRED` (**terminal**: `EXPIRED -> CONFIRMED` throws `ConflictException` / `409`)

## 2. Test Rides (`TestRideService.ALLOWED_TRANSITIONS`, fixed in Phase 41)
- `SCHEDULED` → `SCHEDULED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`
- `COMPLETED`, `CANCELLED`, `NO_SHOW` → **terminal** (`COMPLETED -> CANCELLED` throws `ConflictException` / `409`)

## 3. CRM Leads (`CrmService`)
- `NEW`, `CONTACTED`, `QUALIFIED`, `FOLLOW_UP`, `CONVERTED`, `LOST`, `CLOSED`; unsupported status or note type throws `BadRequestException` (`400`).
