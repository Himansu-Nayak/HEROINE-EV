# HEROINE-EV — API REFERENCE (v1)

**Base URL (Local Dev):** `http://localhost:8080`  
**Swagger UI (Dev Only):** `http://localhost:8080/swagger-ui/index.html` (`disabled` in `prod` profile)

## Endpoints

| Method | Path | Description | Auth |
|---|---|---|---|
| `GET` | `/actuator/health` | Application, DB, and Flyway health check | Public |
| `GET` | `/api/v1/vehicles` | List active vehicle models (`ApiResponse<VehicleSummary[]>`) | Public |
| `GET` | `/api/v1/vehicles/{slug}` | Get vehicle details, variants, and specs (`404` `NOT_FOUND` if missing) | Public |
| `GET` | `/v3/api-docs` | OpenAPI 3 specification (dev/test only) | Public (dev/test) |

## Standard Response Envelope
- **Success:** `{ "success": true, "data": ..., "message": "Success", "timestamp": "..." }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [] }, "timestamp": "..." }`
