# ADR-002: PostgreSQL (`HEROINE-EV`) with UUID Primary Keys
- **Status:** Accepted (2026-12-01)
- **Context:** An existing PostgreSQL database `HEROINE-EV` is already provisioned and must be preserved.
- **Decision:** Use PostgreSQL via Spring Data JPA / Hibernate and `UUID` primary keys on all core tables.
- **Consequences:** Strong relational integrity, non-enumerable public IDs, safe horizontal/sharded future scaling, and zero destructive changes to existing DB state.
