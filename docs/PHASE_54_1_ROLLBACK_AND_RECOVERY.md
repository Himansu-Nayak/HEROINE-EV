# HEROINE-EV — Phase 54.1 Rollback & Recovery

**Date:** 22 December 2026

- Phase 50.3 `deployment/scripts/rollback.sh` supports application-only rollback via atomic `current` symlink switch without mutating the database.
- `backup-db.sh` creates verified pre-deployment PostgreSQL dumps with SHA-256 sidecars.
- **Not yet live-exercised on a staging VPS** (pending staging provisioning).
