package com.heroine.ev;

import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;

@TestConfiguration
class PostgresTestIsolationConfiguration {
    @Bean
    FlywayMigrationStrategy guardedPostgresTestMigrations(DataSource dataSource, Environment environment) {
        return (Flyway flyway) -> {
            PostgresTestIsolationGuard.verify(dataSource, environment);
            flyway.migrate();
        };
    }
}
