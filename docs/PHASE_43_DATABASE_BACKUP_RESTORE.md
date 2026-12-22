# PHASE 43 — DATABASE BACKUP & RESTORE REHEARSAL (POSTGRESQL 17)

Executed locally using PostgreSQL 17 `pg_dump.exe` and `psql.exe`:
1. Created disposable DB `heroine_p43_src`, applied `V1`–`V9` (`ON_ERROR_STOP=1`).
2. Executed `pg_dump` → `44,457` bytes logical SQL backup.
3. Restored into empty DB `heroine_p43_restored` (`ON_ERROR_STOP=1`, exit `0`).
4. Verified restored state: `RESTORED_TABLES=21`, `VEHICLES=3`, `ROLES=3`.
5. Dropped `heroine_p43_src` and `heroine_p43_restored` and deleted temporary backup file cleanly.
