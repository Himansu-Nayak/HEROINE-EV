# HEROINE-EV — Phase 23: CRM Implementation

- **Existing Spring Boot CRM (`CrmService`, `CrmLead`, `CrmLeadNote`, `/admin/crm/leads`):** Preserved intact with `NEW`, `CONTACTED`, `QUALIFIED`, `FOLLOW_UP`, `CONVERTED`, `LOST` lifecycle and audit logging.
- **RBAC Scoping (`src/lib/operations/rbac.ts`):** `CRM_READ` / `CRM_WRITE` permissions enforced per role; `AUDITOR` restricted to read-only.
- **Status:** **VERIFIED** (`mvn test` `24/24` pass, `phase23_operations_rbac.test.mjs` `5/5` pass).
