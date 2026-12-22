# ADR-004: Versioned REST API (`/api/v1`) & Frontend Separation
- **Status:** Accepted (2026-12-01)
- **Context:** Next.js 16 frontend and Spring Boot backend are decoupled over HTTP/JSON.
- **Decision:** Expose versioned `/api/v1/*` REST endpoints returning standardized `ApiResponse<T>` envelopes, documented via OpenAPI 3, consumed by a typed Next.js API client (`src/lib/api/`).
- **Consequences:** Clear frontend/backend contract, independent deployment, explicit CORS allowlist, and smooth migration from prototype `/api/*` routes.
