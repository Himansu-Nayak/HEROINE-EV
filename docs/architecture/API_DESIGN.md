# HEROINE-EV — API ARCHITECTURE

**Date:** 2026-12-01

- **Versioning:** URI path versioning (`/api/v1/...`).
- **Response Envelope (`ApiResponse<T>`):** `{ success, data, message, timestamp }` on 2xx; `{ success: false, error: { code, message, details }, timestamp }` on 4xx/5xx.
- **Pagination & Sorting:** Standard query params `page` (0-indexed), `size` (max 100), `sort` (`field,asc|desc`).
- **Validation:** Jakarta Bean Validation (`@Valid`) on request records; field-level details returned in `error.details`.
- **OpenAPI / Swagger:** SpringDoc OpenAPI 3 enabled in `dev`/`test` (`/swagger-ui/index.html`, `/v3/api-docs`), disabled in `prod`.
- **Rate Limiting Strategy:** Token-bucket / sliding-window rate limiting at reverse proxy + Redis in Phase 15+.
