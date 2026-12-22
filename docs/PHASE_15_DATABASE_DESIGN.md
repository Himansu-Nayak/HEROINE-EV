# HEROINE-EV — PHASE 15 DATABASE DESIGN

**Date:** 2026-12-01  
**Database:** PostgreSQL `17.8` (`HEROINE-EV`)

- **Flyway `V4__extend_identity_and_rbac.sql`:** Extended `users` (`first_name`, `last_name`, `normalized_email` UNIQUE, `failed_login_attempts`, `locked_until`, `last_login_at`, `password_changed_at`, expanded `chk_users_status` check constraint), set `DEFAULT CURRENT_TIMESTAMP` on `user_roles.granted_at`, seeded 12 permissions and `CUSTOMER`/`ADMIN` `role_permissions` mappings.
- **Flyway `V5__create_auth_tokens_and_sessions.sql`:** Added `auth_sessions` (`token_hash` UNIQUE, `user_id` FK, `expires_at`, `revoked_at`, `ip_hash`, `user_agent`), `verification_tokens` (`token_hash` UNIQUE, `expires_at`, `used_at`), and `password_reset_tokens` (`token_hash` UNIQUE, `expires_at`, `used_at`).
- **Customer Association:** 1-to-1 transactional `User` ↔ `Customer` created atomically during `AuthService.register()`, preventing orphan or duplicate customer records.
