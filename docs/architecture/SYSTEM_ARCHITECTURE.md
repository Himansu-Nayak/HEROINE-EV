# HEROINE-EV — SYSTEM ARCHITECTURE

**Date:** 2026-12-01  
**Pattern:** Production-Oriented Modular Monolith (Frontend + Spring Boot Backend + PostgreSQL)

---

## 1. System Context Diagram

```mermaid
flowchart LR
  User["Rider / Owner / Dealer Browser"] -->|HTTPS| Proxy["Reverse Proxy / TLS Edge"]
  Proxy -->|SSR / Static| Next["Next.js 16 Frontend (Port 3000)"]
  User -->|REST JSON + Request-ID| Next
  Next -->|Typed API Client /api/v1/*| API["Spring Boot 3 / Java 21 Modular Monolith (Port 8080)"]
  API -->|JDBC / HikariCP + Flyway| PG[("PostgreSQL HEROINE-EV (Port 5432)")]
  API -.->|Phase 15+ Future| Ext["OIDC / Payment / SMS / Email / Telemetry"]
```

## 2. Architectural Layers & Security Boundaries

1. **Presentation Layer (`Next.js 16 + React 19`):** Serves the Stitch-approved consumer storefront and Aura Owner Portal; communicates with the backend exclusively through `src/lib/api/*` (`NEXT_PUBLIC_API_BASE_URL`). No private secrets are exposed in `NEXT_PUBLIC_*`.
2. **Backend API Layer (`Java 21 + Spring Boot`):** Modular monolith (`com.heroine.ev`) exposing versioned `/api/v1/*` REST endpoints, standardized `ApiResponse<T>`, global exception handling, Bean Validation, OpenAPI 3 (`/swagger-ui/index.html` in dev only), and `/actuator/health`.
3. **Persistence Layer (`PostgreSQL HEROINE-EV`):** Managed exclusively via forward-only Flyway migrations (`V1__`, `V2__`, `V3__`), UUID primary keys, strict foreign keys, check constraints, and `UTC` timestamps.
4. **CORS & Network Boundary:** Spring MVC CORS allows only explicit origins (`APP_CORS_ALLOWED_ORIGINS`, default `http://localhost:3000`), rejecting unauthorized origins.
