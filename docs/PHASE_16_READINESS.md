# HEROINE-EV — PHASE 16 READINESS
## CORE BUSINESS APIS & CUSTOMER LIFECYCLE

**Prerequisites Met:** Live PostgreSQL `17.8` (`HEROINE-EV`), Flyway `V1`–`V5`, Spring Security `HttpOnly` session auth, RBAC (`CUSTOMER`, `ADMIN`), and Customer profile foundation.

**Planned Phase 16 Modules:**
1. Dealer directory & studio availability (`dealers`, `dealer_locations`, `dealer_inventory`)
2. Test ride booking & digital pass persistence (`POST /api/v1/test-rides`, migrating from prototype `/api/test-rides`)
3. Vehicle reservations & payment order orchestration (`POST /api/v1/reservations`)
4. Customer inquiries, CRM lead management & notification adapter (Resend/SES + SMS/WhatsApp)
