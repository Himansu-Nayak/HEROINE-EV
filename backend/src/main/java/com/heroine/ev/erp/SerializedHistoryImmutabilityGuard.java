package com.heroine.ev.erp;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;

/**
 * Installs PostgreSQL BEFORE UPDATE OR DELETE immutability triggers on serialized vehicle
 * history and component history tables when running against PostgreSQL (production & PG17 CI).
 */
@Component
public class SerializedHistoryImmutabilityGuard {

    private final DataSource dataSource;
    private final JdbcTemplate jdbc;

    public SerializedHistoryImmutabilityGuard(DataSource dataSource, JdbcTemplate jdbc) {
        this.dataSource = dataSource;
        this.jdbc = jdbc;
    }

    @PostConstruct
    public void installPostgresImmutabilityTriggers() {
        try (Connection conn = dataSource.getConnection()) {
            String dbName = conn.getMetaData().getDatabaseProductName();
            if (dbName == null || !dbName.toLowerCase().contains("postgresql")) {
                return;
            }
        } catch (Exception ex) {
            return;
        }

        jdbc.execute("""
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
            jdbc.execute("DROP TRIGGER IF EXISTS " + target[0] + " ON " + target[1]);
            jdbc.execute("DROP TRIGGER IF EXISTS trg_svc_no_delete ON " + target[1]);
            jdbc.execute("DROP TRIGGER IF EXISTS trg_demo_svc_no_delete ON " + target[1]);
            jdbc.execute("CREATE TRIGGER " + target[0] + " BEFORE UPDATE OR DELETE ON " + target[1]
                    + " FOR EACH ROW EXECUTE FUNCTION prevent_serialized_history_mutation()");
        }
    }
}
