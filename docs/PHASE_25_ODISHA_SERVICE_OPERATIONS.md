# HEROINE-EV — Phase 25: Odisha Service Operations

- **Status:** **IMPLEMENTED & VERIFIED** (All 30 districts digital-service-ready; physical coverage honestly marked `SERVICE_COVERAGE_UNVERIFIED` / `COMING_SOON`)
- **Module (`src/lib/operations/service-routing.ts`):**
  - Validates all 30 official Odisha districts (`ODISHA_DISTRICTS`) and Odisha PIN codes (`/^7[5-7]\d{4}$/`).
  - Routes districts without verified physical providers to `CENTRAL_ODISHA_OPERATIONS_QUEUE` with `etaAvailable: false`.
  - Enforces `NEW → TRIAGED → ASSIGNED → IN_PROGRESS → WAITING_FOR_CUSTOMER / WAITING_FOR_PARTS → RESOLVED → CLOSED` workflow transitions.
- **API Integration (`src/app/api/service-bookings/route.ts`):** Attaches `workflowStatus: 'NEW'` and `routing` metadata.
