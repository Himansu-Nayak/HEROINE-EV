package com.heroine.ev;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.List;
import java.util.Locale;

/** Verifies a run-owned PostgreSQL target before Flyway is allowed to migrate it. */
final class PostgresTestIsolationGuard {
    private static final List<String> FORBIDDEN_OVERRIDES = List.of(
            "DATABASE_URL", "PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD",
            "PGSERVICE", "PGSERVICEFILE", "PGSSLMODE", "PGOPTIONS", "SPRING_DATASOURCE_URL"
    );

    private PostgresTestIsolationGuard() {}

    static void verify(DataSource dataSource, Environment environment) {
        String runId = required("HEROINE_TEST_RUN_ID");
        if (!runId.matches("p48-[0-9]{14}-[a-f0-9]{32}")) {
            throw new IllegalStateException("Disposable PostgreSQL guard: invalid test-run identifier.");
        }
        if (!"disposable-postgres".equals(System.getenv("HEROINE_TEST_MODE"))) {
            throw new IllegalStateException("Disposable PostgreSQL guard: explicit test-only mode is required.");
        }
        for (String key : FORBIDDEN_OVERRIDES) {
            if (System.getenv(key) != null && !System.getenv(key).isBlank()) {
                throw new IllegalStateException("Disposable PostgreSQL guard: unexpected " + key + " override.");
            }
        }

        String host = required("DB_HOST");
        String port = required("DB_PORT");
        String database = required("DB_NAME");
        String username = required("DB_USERNAME");
        required("DB_PASSWORD");
        String dataDirectory = required("HEROINE_TEST_PGDATA");
        String markerPath = required("HEROINE_TEST_OWNER_MARKER");
        if (!"127.0.0.1".equals(host) || !host.equals(System.getenv("HEROINE_TEST_DB_HOST")) ||
                !port.equals(System.getenv("HEROINE_TEST_DB_PORT")) || "5432".equals(port) ||
                !database.matches("h48_[a-f0-9]{12}") ||
                List.of("heroine-ev_test", "heroine_ev_test", "heroine-ev", "heroine_ev", "heroine_ev_db")
                        .contains(database.toLowerCase(Locale.ROOT)) ||
                !database.equals(environment.getProperty("DB_NAME"))) {
            throw new IllegalStateException("Disposable PostgreSQL guard: configured target is not the expected isolated loopback database.");
        }
        String expectedJdbcUrl = "jdbc:postgresql://" + host + ":" + port + "/" + database;
        if (!expectedJdbcUrl.equals(environment.getProperty("spring.datasource.url"))) {
            throw new IllegalStateException("Disposable PostgreSQL guard: Spring datasource URL differs from the approved run target.");
        }
        Path marker = Path.of(markerPath).toAbsolutePath().normalize();
        Path expectedRoot = Path.of(System.getProperty("java.io.tmpdir"), "heroine-phase48-" + runId)
                .toAbsolutePath().normalize();
        if (!expectedRoot.equals(marker.getParent()) || !Files.isRegularFile(marker) || !Path.of(dataDirectory).isAbsolute()) {
            throw new IllegalStateException("Disposable PostgreSQL guard: run-owned temporary marker or data directory is invalid.");
        }
        try {
            JsonNode owner = new ObjectMapper().readTree(marker.toFile());
            if (!"48.0.1".equals(owner.path("phase").asText()) ||
                    !runId.equals(owner.path("runId").asText()) ||
                    !database.equals(owner.path("database").asText()) ||
                    !host.equals(owner.path("host").asText()) ||
                    Integer.parseInt(port) != owner.path("port").asInt() ||
                    !normalize(dataDirectory).equals(normalize(owner.path("dataDirectory").asText()))) {
                throw new IllegalStateException("Disposable PostgreSQL guard: owner marker does not match this test run.");
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Disposable PostgreSQL guard: owner marker cannot be validated.");
        }

        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery("""
                     SELECT current_database(), current_user, host(inet_server_addr()), inet_server_port(),
                            current_setting('data_directory'), current_setting('server_version_num')::integer,
                            current_setting('server_encoding'), current_setting('client_encoding'),
                            run_id, data_directory, database_name
                       FROM phase48_guard.phase48_test_identity WHERE singleton = true
                     """)) {
            if (!rs.next()) throw new IllegalStateException("Disposable PostgreSQL guard: database run marker row is absent.");
            int version = rs.getInt(6);
            List<String> mismatches = new java.util.ArrayList<>();
            if (!database.equals(rs.getString(1))) mismatches.add("database");
            if (!username.equals(rs.getString(2))) mismatches.add("user");
            if (!host.equals(rs.getString(3))) mismatches.add("server_address");
            if (Integer.parseInt(port) != rs.getInt(4)) mismatches.add("server_port");
            if (!normalize(dataDirectory).equals(normalize(rs.getString(5)))) mismatches.add("data_directory");
            if (version < 170000 || version >= 180000) mismatches.add("server_version");
            if (!"UTF8".equals(rs.getString(7))) mismatches.add("server_encoding");
            if (!"UTF8".equals(rs.getString(8))) mismatches.add("client_encoding");
            if (!runId.equals(rs.getString(9))) mismatches.add("run_id");
            if (!normalize(dataDirectory).equals(normalize(rs.getString(10)))) mismatches.add("marked_data_directory");
            if (!database.equals(rs.getString(11))) mismatches.add("marked_database");
            if (!mismatches.isEmpty()) {
                throw new IllegalStateException(
                        "Disposable PostgreSQL guard: connected server identity does not match this run ("
                                + String.join(", ", mismatches) + ")."
                );
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Disposable PostgreSQL guard: cannot establish database identity before migrations.");
        }
    }

    private static String required(String key) {
        String value = System.getenv(key);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Disposable PostgreSQL guard: required " + key + " is missing.");
        }
        return value.trim();
    }

    private static String normalize(String value) {
        return Path.of(value.replace('/', '\\')).normalize().toString().replace('/', '\\').toLowerCase(Locale.ROOT);
    }
}
