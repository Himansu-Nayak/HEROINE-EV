# ADR-003: Forward-Only Flyway Schema Migrations
- **Status:** Accepted (2026-12-01)
- **Context:** Schema evolution must be deterministic, auditable, and safe for an existing PostgreSQL database.
- **Decision:** Use Flyway with versioned SQL migrations (`V1__`, `V2__`, `V3__`) and `hibernate.ddl-auto=validate`.
- **Consequences:** Prevents accidental Hibernate auto-DDL drops/alterations, enforces code-reviewed SQL changes, and runs identically in tests and production.
