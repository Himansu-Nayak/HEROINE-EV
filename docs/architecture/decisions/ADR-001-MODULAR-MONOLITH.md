# ADR-001: Modular Monolith with Java 21 & Spring Boot
- **Status:** Accepted (2026-12-01)
- **Context:** HEROINE-EV requires a production backend with strong domain boundaries, transactional integrity, and rapid iteration without distributed-systems overhead.
- **Decision:** Build a Java 21 + Spring Boot modular monolith (`com.heroine.ev`) separated by domain packages (`identity`, `customer`, `vehicle`, `common`) with Maven as the build tool.
- **Consequences:** Single deployable unit, ACID transactions across domains, clean module boundaries that allow future microservice extraction if scale demands.
