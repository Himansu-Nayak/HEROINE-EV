package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.sql.Connection;
import java.sql.Statement;

/**
 * Flyway migration V17.1: Installs PostgreSQL BEFORE UPDATE OR DELETE immutability triggers
 * on serialized vehicle history and serialized component history tables (production and demo_workspace).
 * Skipped on H2 in-memory test databases where PL/pgSQL triggers are not supported.
 */
public class V17_1__SerializedHistoryImmutabilityTriggers extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        Connection conn = context.getConnection();
        String dbName = conn.getMetaData().getDatabaseProductName();
        if (dbName == null || !dbName.toLowerCase().contains("postgresql")) {
            return;
        }

        try (Statement stmt = conn.createStatement()) {
            stmt.execute("""
                CREATE OR REPLACE FUNCTION prevent_serialized_history_mutation()
                RETURNS TRIGGER AS $$
                BEGIN
                    IF TG_OP = 'DELETE' THEN
                        RAISE EXCEPTION 'Immutable serialized vehicle/component history cannot be deleted (%)', TG_TABLE_NAME;
                    END IF;
                    IF TG_OP = 'UPDATE' THEN
                        RAISE EXCEPTION 'Immutable serialized vehicle/component history cannot be modified (%)', TG_TABLE_NAME;
                    END IF;
                    RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;
                """);

            for (String[] target : new String[][]{
                    {"trg_svh_immutable", "serialized_vehicle_history"},
                    {"trg_svc_immutable", "serialized_vehicle_components"},
                    {"trg_demo_svh_immutable", "demo_workspace.demo_serialized_vehicle_history"},
                    {"trg_demo_svc_immutable", "demo_workspace.demo_serialized_vehicle_components"}
            }) {
                stmt.execute("DROP TRIGGER IF EXISTS " + target[0] + " ON " + target[1]);
                stmt.execute("DROP TRIGGER IF EXISTS trg_svc_no_delete ON " + target[1]);
                stmt.execute("DROP TRIGGER IF EXISTS trg_demo_svc_no_delete ON " + target[1]);
                stmt.execute("CREATE TRIGGER " + target[0] + " BEFORE UPDATE OR DELETE ON " + target[1]
                        + " FOR EACH ROW EXECUTE FUNCTION prevent_serialized_history_mutation()");
            }
        }
    }
}
