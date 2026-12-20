package com.heroine.ev;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Requires a run-owned disposable PostgreSQL 17 cluster prepared by
 * scripts/test/run-disposable-postgres.(ps1|sh). Excluded from default Surefire
 * runs via the "disposable-postgres" tag and executed only through the
 * disposable-postgres Maven profile.
 */
@Tag("disposable-postgres")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("postgres-test")
@Import(PostgresTestIsolationConfiguration.class)
class PostgresMigrationVerificationTest {
    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void appliesAllThirteenMigrationsToTheVerifiedDisposableDatabase() {
        List<String> versions = jdbc.queryForList(
                "SELECT version FROM flyway_schema_history WHERE success = TRUE AND version IS NOT NULL ORDER BY installed_rank",
                String.class
        );
        assertEquals(13, versions.size(), "Expected all V1-V13 migrations in the fresh test database");
        assertEquals(List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13"), versions);
        assertTrue(jdbc.queryForObject("SELECT current_setting('server_encoding') = 'UTF8'", Boolean.class));
    }
}
