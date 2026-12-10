# HEROINE-EV — Phase 26: Access & Operations Audit

- **Server-Side Authority:** Reservations, test rides, and service tickets validate schemas, vehicle configurations (`buildConfigurationSummary`), Odisha 30-district routing (`routeOdishaServiceRequest`), and state transitions (`RESERVATION_TRANSITIONS`, `TEST_RIDE_TRANSITIONS`, `canTransitionServiceStatus`) strictly on the server.
- **RBAC & Tenant Isolation:** Preserved Phase 23 `rbac.ts` boundaries (`tests/phase23_operations_rbac.test.mjs`), dealer isolation, customer ownership, and PII masking (`maskEmail`).
- **Concurrent Updates:** `transitionReservationStatus`, `transitionTestRideStatus`, and `transitionServiceTicket` enforce `FOR UPDATE` row locking + `version` optimistic concurrency checks.
