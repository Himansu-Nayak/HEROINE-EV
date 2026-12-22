# HEROINE-EV — SECURITY ARCHITECTURE

**Date:** 2026-12-01

- **Authentication & Sessions (Phase 15):** Spring Security stateless JWT / OIDC or HTTP-only secure session cookies; BCrypt/Argon2id password hashing; short-lived OTPs hashed at rest with attempt limits.
- **Authorization & RBAC:** `users` ↔ `user_roles` ↔ `roles` ↔ `role_permissions` ↔ `permissions`; row-level ownership checks (`customer.userId == currentUserId`).
- **CORS:** Explicit allowlist via `APP_CORS_ALLOWED_ORIGINS` (never `*` with credentials).
- **SQL Injection & Input Validation:** JPA/Hibernate parameterized queries + Jakarta `@Valid` DTOs.
- **Secrets & Privacy:** `.env` / secret manager only; zero secrets in `NEXT_PUBLIC_*`, logs, or Git; `GlobalExceptionHandler` strips stack traces and SQL errors; `audit_logs` records security-relevant actions without raw PII.
