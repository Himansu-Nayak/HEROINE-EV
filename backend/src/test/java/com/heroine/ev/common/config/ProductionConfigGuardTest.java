package com.heroine.ev.common.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductionConfigGuardTest {

    private static MockEnvironment validEnvironment() {
        MockEnvironment environment = new MockEnvironment();
        environment.setProperty("spring.datasource.url", "jdbc:postgresql://db.internal:5432/heroine");
        environment.setProperty("spring.datasource.username", "heroine_app");
        environment.setProperty("spring.datasource.password", "super-secret-password-value");
        environment.setProperty("app.cors.allowed-origins", "https://heroineev.com");
        environment.setProperty("app.security.cookie-secure", "true");
        environment.setProperty("app.security.trust-forwarded-headers", "false");
        return environment;
    }

    @Test
    void acceptsACompleteProductionConfiguration() {
        assertDoesNotThrow(() -> new ProductionConfigGuard(validEnvironment()).validate());
    }

    @Test
    void rejectsMissingDatasourceConfigurationWithoutLeakingSecrets() {
        MockEnvironment environment = validEnvironment();
        environment.setProperty("spring.datasource.password", "");

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> new ProductionConfigGuard(environment).validate()
        );
        assertTrue(error.getMessage().contains("DB_PASSWORD"));
        assertFalse(error.getMessage().contains("super-secret-password-value"));
    }

    @Test
    void rejectsWildcardAndNonHttpsCorsOrigins() {
        MockEnvironment wildcard = validEnvironment();
        wildcard.setProperty("app.cors.allowed-origins", "https://heroineev.com,*");
        assertThrows(
                IllegalStateException.class,
                () -> new ProductionConfigGuard(wildcard).validate()
        );

        MockEnvironment loopback = validEnvironment();
        loopback.setProperty("app.cors.allowed-origins", "http://localhost:3000");
        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> new ProductionConfigGuard(loopback).validate()
        );
        assertTrue(error.getMessage().contains("APP_CORS_ALLOWED_ORIGINS"));
    }

    @Test
    void rejectsInsecureCookiesAndTrustedForwardedHeadersInProduction() {
        MockEnvironment insecureCookie = validEnvironment();
        insecureCookie.setProperty("app.security.cookie-secure", "false");
        assertThrows(
                IllegalStateException.class,
                () -> new ProductionConfigGuard(insecureCookie).validate()
        );

        MockEnvironment forwarded = validEnvironment();
        forwarded.setProperty("app.security.trust-forwarded-headers", "true");
        assertThrows(
                IllegalStateException.class,
                () -> new ProductionConfigGuard(forwarded).validate()
        );
    }
}
