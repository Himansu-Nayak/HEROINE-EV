# PHASE 41 — ERROR HANDLING REPORT

Verified `GlobalExceptionHandler`:
- `MethodArgumentNotValidException` / `BadRequestException` / malformed JSON → `400 BAD_REQUEST` / `VALIDATION_ERROR`
- `UnauthorizedException` → `401 UNAUTHORIZED`
- `AccessDeniedException` → `403 FORBIDDEN`
- `ResourceNotFoundException` → `404 NOT_FOUND`
- `ConflictException` (duplicate bookings, invalid state transitions) → `409 CONFLICT`
- `RateLimitExceededException` → `429 RATE_LIMITED`
- Unhandled `Exception` → `500 INTERNAL_ERROR` (no SQL/stack-trace leakage)
