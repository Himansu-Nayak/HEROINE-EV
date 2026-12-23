package com.heroine.ev.erp;

import jakarta.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;

/**
 * Read-only startup verification that Flyway-installed PostgreSQL BEFORE UPDATE OR DELETE
 * immutability triggers exist on serialized vehicle history and component history tables.
 * Trigger DDL is owned exclusively by Flyway migration V17.1.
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
    public void verifyPostgresImmutabilityTriggers() {
        try (Connection conn = dataSource.getConnection()) {
            String dbName = conn.getMetaData().getDatabaseProductName();
            if (dbName == null || !dbName.toLowerCase().contains("postgresql")) {
                return;
            }
        } catch (Exception ex) {
            return;
        }

        for (String[] target : new String[][]{
                {"trg_svh_immutable", "public", "serialized_vehicle_history"},
                {"trg_svc_immutable", "public", "serialized_vehicle_components"},
                {"trg_demo_svh_immutable", "demo_workspace", "demo_serialized_vehicle_history"},
                {"trg_demo_svc_immutable", "demo_workspace", "demo_serialized_vehicle_components"}
        }) {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.triggers " +
                    "WHERE trigger_name = ? AND event_object_schema = ? AND event_object_table = ?",
                    Integer.class, target[0], target[1], target[2]
            );
            if (count == null || count < 2) {
                throw new IllegalStateException(
                        "Missing Flyway-installed immutability trigger " + target[0] + " on " + target[1] + "." + target[2]);
            }
        }
    }
}
