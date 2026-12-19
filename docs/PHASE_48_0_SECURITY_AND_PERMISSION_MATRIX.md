# HEROINE-EV — Phase 48.0 Security and Permission Matrix

This is a proposed mapping framework. Existing persisted role codes and permissions must be preserved. Frontend checks only affect navigation; authorization remains enforced on the server.

## Existing evidence

- Backend identity has `Role` and `Permission` entities plus user-role and role-permission mappings (V1/V4).
- Spring Security/session/auth filters, CSRF filter, rate limiter, password policy, principal/session resolution, and audit service exist under `backend/src/main/java/com/heroine/ev/common` and `identity`.
- Frontend `src/lib/operations/rbac.ts` declares roles including `SUPER_ADMIN`, `ADMIN`, `OPERATIONS_MANAGER`, sales/dealer/service/support/auditor/customer and permissions for CRM, reservations, dealer management, inventory, service, analytics, audit and PII access.
- Role/permission implementations are not identical across backend seed, frontend helpers and the requested Phase48 role list. No role-code replacement is authorized.

## Proposed capability matrix (must be reconciled against persisted permissions before coding)

| Logical capability | Candidate roles | Required server enforcement |
|---|---|---|
| View catalogue | authenticated users; public read only for published models | publication visibility; no draft leakage |
| Maintain catalogue | company admin / super admin | dedicated catalogue write permission; audit every change |
| View global inventory | inventory manager / operations manager / authorized admin | server-scoped query; audit read if policy requires |
| Register/receive/move stock | inventory manager / explicitly authorized operations | granular write permission, state machine, transaction, expected version |
| Dealer-local inventory | dealer admin/staff with membership | derive dealer scope from authenticated principal; reject foreign dealer IDs |
| CRM/customer data | assigned sales/support roles with explicit PII permission | object-level ownership, masking, purpose limitation, audit sensitive access |
| Booking/reservation operations | existing authorized staff/customer owner | verify actor and resource ownership; preserve existing reservation rules |
| Payment/finance | finance permission only | no manual “mark paid”; webhook signature/idempotency; immutable audit |
| Service/warranty | service manager/advisor/assigned technician | assignment-scoped customer/vehicle access; approval separation |
| Telemetry/location | dedicated operational role and vehicle/customer ownership | deny by default; time-bound, provenance-labeled data |
| Reports/export | report permission per data class | server-side filter and PII/financial export control |
| Audit logs | auditor/admin permission | read-only access; prevent tampering through application APIs |

## Logical requested roles versus current roles

Requested concepts (Super Administrator, Company Administrator, Operations Manager, Inventory Manager, Dealer Administrator, Sales Manager/Executive, Finance Manager, Service Manager, Technician, Customer Support, Customer) must map additively to actual existing codes. Some current codes exist only in frontend helpers or have different names. Technician, Inventory Manager, Finance Manager and Company Administrator are not assumed to exist as persisted backend roles until migration seed and database mappings are verified. Keep existing assignments valid.

## Mandatory checks for any implementation

- Backend method/service authorization and object-level checks; do not trust route visibility.
- Dealer and customer isolation tests using synthetic principals and records.
- Deny by default; explicit permission-to-action mapping.
- Preserve CSRF/session/rate limit controls and signed webhook behavior.
- No secrets or customer data in logs, metrics, demo fixtures or reports.
- Separate request, approval and execution permissions for sensitive stock/finance transitions.
- Audit actor, action, resource, result and correlation reference without copying sensitive payloads.
