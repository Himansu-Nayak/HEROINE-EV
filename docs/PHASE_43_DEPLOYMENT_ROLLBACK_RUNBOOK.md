# PHASE 43 — DEPLOYMENT & ROLLBACK RUNBOOK

## Pre-Deployment Checklist (Requires Owner Approval)
1. Confirm Veloce Urban base price (`₹1,14,900` vs `₹1,19,900`) and run `pg_dump` pre-migration backup.
2. Verify `SPRING_PROFILES_ACTIVE=prod`, `app.security.cookie-secure=true`, `APP_CORS_ALLOWED_ORIGINS`, and runtime secrets.
3. Deploy database migrations (`Flyway` append-only), backend jar/container, and Next.js production build.

## Rollback Procedure
1. **Application Rollback:** Revert to previous tagged backend jar/image and Next.js build artifact.
2. **Database Recovery:** Do **not** edit applied Flyway migrations; restore pre-migration `pg_dump` backup (`psql -v ON_ERROR_STOP=1`) if a schema rollback is required.
