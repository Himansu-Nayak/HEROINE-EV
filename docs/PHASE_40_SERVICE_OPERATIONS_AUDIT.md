# PHASE 40 — SERVICE OPERATIONS AUDIT

- On PR #1 branch (`feat/heroine-pr1-security-functional-remediation`), `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/support`, `/api/careers`, and `/api/newsletter` validate via Zod and persist truthfully to PostgreSQL `crm_leads` via `InquiryController` (`201 Created`, `persisted: true`), returning `503` when backend is offline.
- Dedicated after-sales service/warranty tables (`V12`) reside on stacked Phase 23–34 branches (`V1`–`V13` PostgreSQL 17 migration compatibility already verified).
