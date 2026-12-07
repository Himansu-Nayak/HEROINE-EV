# HEROINE-EV — PHASE 15 MIGRATION REPORT

**Date:** 2026-12-01  
**Pre-Phase-15 Backup:** `HEROINE-EV-phase15-pre-backup.dump` (`24,507 bytes`, `pg_dump -Fc`, gitignored)  
**Isolated Test DB Verification:** `HEROINE-EV_TEST` (`PostgreSQL 17.8`) → Flyway `V1`–`V5` + `/actuator/health` `200 UP`  
**Live `HEROINE-EV` Verification (`PostgreSQL 17.8`, port `5432`):**
- `V1` (`-1415240164`), `V2` (`-443652818`), `V3` (`-248712285`), `V4` (`1317685764`), `V5` (`1476378596`) — all `success = t`.
- `permissions` count: `12`. Hibernate `ddl-auto: validate` passed cleanly.
