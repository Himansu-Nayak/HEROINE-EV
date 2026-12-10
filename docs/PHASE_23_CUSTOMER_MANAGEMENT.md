# HEROINE-EV — Phase 23: Customer Management

- **Ownership & Anti-IDOR:** `canAccessCustomerRecord(principal, recordUserId)` blocks cross-customer access unless `GLOBAL_DEALER_SCOPE` is held.
- **Data Minimization:** `maskEmail` (`r***@heroineev.com`) and `maskPhone` (`******3210`) mask sensitive fields in operational lists.
- **Status:** **VERIFIED** (`tests/phase23_operations_rbac.test.mjs`).
