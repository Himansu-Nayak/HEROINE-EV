# HEROINE-EV — Phase 26: Service Request Durability

- **Implementation:** `createDurableServiceTicket` and `transitionServiceTicket` in `src/lib/operations/durable-workflows.ts`, wired into `src/app/api/service-bookings/route.ts`.
- **Odisha 30-District Preservation:** Uses `routeOdishaServiceRequest` from `src/lib/operations/service-routing.ts` (validating all 30 official `ODISHA_DISTRICTS` and Odisha PINs `/^7[5-7]\d{4}$/`). Districts without verified physical centres continue routing to `CENTRAL_ODISHA_OPERATIONS_QUEUE` with `etaAvailable: false` and zero fabricated dealer/technician assignments.
- **Durability & Concurrency:** Persisted in `api_service_tickets` with `version` optimistic locking + `SELECT ... FOR UPDATE` and validated against `canTransitionServiceStatus` (`NEW -> TRIAGED -> ASSIGNED -> IN_PROGRESS -> WAITING_FOR_CUSTOMER | WAITING_FOR_PARTS -> RESOLVED -> CLOSED`).
