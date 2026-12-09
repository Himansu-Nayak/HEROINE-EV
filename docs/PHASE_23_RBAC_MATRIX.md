# HEROINE-EV — Phase 23: RBAC Matrix

| Role | Scope | CRM & Leads | Reservations | Dealers & Users | Inventory | Service / Warranty | Payment Status Mutation | Audit Logs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | Global | Full | Full | Full | Full | Full | Gateway-verified only | Read |
| `ADMIN` | Global | Full | Operational | Full | Full | Full | Gateway-verified only | Read |
| `OPERATIONS_MANAGER` | Global | Read | Operational | Read | Adjust | Full | Forbidden | Read |
| `SALES_MANAGER` | Global | Full | Operational | Read | Read | Read | Forbidden | None |
| `DEALER_OWNER` / `DEALER_ADMIN` | Own Dealer | Assigned only | Assigned only | Own Dealer | Own Dealer | Assigned only | Forbidden | Own Dealer |
| `DEALER_MANAGER` | Own Dealer | Assigned only | Assigned only | Read own | Read own | Assigned only | Forbidden | None |
| `DEALER_SALES_EXECUTIVE` | Own Dealer | Assigned leads | View assigned | None | Read own | None | Forbidden | None |
| `SERVICE_MANAGER` / `SERVICE_ADVISOR` | Assigned Hub | None | Read assigned | None | Parts/Read | Full / Assigned | Forbidden | None |
| `SUPPORT_AGENT` | Global Queue | Read | Read | Read | None | Support/Warranty | Forbidden | None |
| `AUDITOR` | Global | Read (masked) | Read (masked) | Read | Read | Read | Forbidden | Full Read |
