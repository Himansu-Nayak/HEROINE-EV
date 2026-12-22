# HEROINE-EV — Database Migration Report (`heroine_ev_db`)

**Target Database:** `heroine_ev_db` (`127.0.0.1:5432`, PostgreSQL 18.6)  
**Target User:** `heroine_ev_user` (least-privilege, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`)  
**Pre-Migration Backup:** `/opt/heroine-ev/backups/heroine_ev_db_pre_flyway_20261207140153.dump` (verified with `pg_restore -l`)

---

## 1. Flyway Migration Execution (`V1`–`V9`)

| Rank | Version | Description | Success |
| --- | --- | --- | --- |
| 1 | `1` | `create foundation tables` | `t` |
| 2 | `2` | `create customer tables` | `t` |
| 3 | `3` | `create vehicle catalog tables` | `t` |
| 4 | `4` | `extend identity and rbac` | `t` |
| 5 | `5` | `create auth tokens and sessions` | `t` |
| 6 | `6` | `create dealer and crm tables` | `t` |
| 7 | `7` | `create test rides and reservations` | `t` |
| 8 | `8` | `phase18 crm operations` | `t` |
| 9 | `9` | `phase19 notification infrastructure` | `t` |

- **Resulting Schema:** `22` tables in `public` schema, all owned by `heroine_ev_user`.
- **Isolation Confirmed:** `ohotech_db`, `mect_db`, and `mect_staging_db` were never touched.
