# PHASE 42 — DOMAIN STATE MACHINE VERIFICATION

Verified in `Phase41BackendAssuranceTest` (`36/36` Maven tests pass):
- **Reservations (`ReservationService.ALLOWED_TRANSITIONS`):**
  - `HELD` → `CONFIRMED`, `CANCELLED`, `EXPIRED` (**PASS**)
  - `CONFIRMED` → `CANCELLED` (**PASS**)
  - `EXPIRED` → `CONFIRMED` (**REJECTED `409 ConflictException`**)
  - `CANCELLED` → `CONFIRMED` (**REJECTED `409 ConflictException`**)
  - Unsupported string → **REJECTED `400 BadRequestException`**
- **Test Rides (`TestRideService.ALLOWED_TRANSITIONS`):**
  - `SCHEDULED` → `COMPLETED`, `CANCELLED`, `NO_SHOW` (**PASS**)
  - `COMPLETED` → `CANCELLED` (**REJECTED `409 ConflictException`**)
  - Unsupported string → **REJECTED `400 BadRequestException`**
- **CRM Leads (`CrmService`):** `NEW` → `CONTACTED` (**PASS**); invalid status/noteType → `400 BadRequestException`.
