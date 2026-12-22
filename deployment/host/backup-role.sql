-- HEROINE-EV read-only PostgreSQL backup role.
--
-- Executed by deployment/host/provision-host.sh (owner-approved, not automatic)
-- as the postgres superuser via:
--   sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -v db_name=heroine_ev_db
--
-- The LOGIN password is set by provision-host.sh from a locally generated random
-- value and written only to /opt/heroine-ev/deploy/db-backup.env (0600, owned by
-- the deploy account). No password is stored in this file.
--
-- The role can read all data in heroine_ev_db for pg_dump, and cannot write,
-- create roles/databases, or connect to other application databases.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'heroine_ev_backup') THEN
    CREATE ROLE heroine_ev_backup LOGIN;
  END IF;
END
$$;

GRANT pg_read_all_data TO heroine_ev_backup;
GRANT CONNECT ON DATABASE :"db_name" TO heroine_ev_backup;
