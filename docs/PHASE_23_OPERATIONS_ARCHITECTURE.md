# HEROINE-EV — Phase 23: Operations Architecture

- **Authorization & Masking (`src/lib/operations/rbac.ts`):** Central RBAC permission evaluator, dealer-isolation guard (`canAccessDealerRecord`), and PII masking helpers (`maskEmail`, `maskPhone`).
- **Database Schema (`V12__phase23_operations_inventory_service.sql`):**
  - `dealer_users`, `vehicle_inventory`, `inventory_movements`, `service_requests`.
- **Operational Workspaces:**
  - **Admin Control Center:** `/admin/*` including new `/admin/service` unified after-sales queue and `/admin/reports` revenue-distinction banner.
  - **Dedicated Dealer Portal:** `/dealer` (`src/app/(admin)/dealer/page.tsx`) with assigned leads, reservations, inventory visibility, and service queue.
