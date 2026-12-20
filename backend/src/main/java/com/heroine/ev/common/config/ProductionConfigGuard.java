package com.heroine.ev.common.config;

import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Arrays;

/**
 * Fail-fast startup validation for production deployments. Only validates
 * presence/shape of configuration and never logs secret values.
 */
@Component
@Profile("prod")
public class ProductionConfigGuard {

    private final Environment environment;

    public ProductionConfigGuard(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validate() {
        StringBuilder errors = new StringBuilder();

        if (blank(environment.getProperty("spring.datasource.username"))) {
            errors.append("DB_USERNAME is required; ");
        }
        if (blank(environment.getProperty("spring.datasource.password"))) {
            errors.append("DB_PASSWORD is required; ");
        }
        if (blank(environment.getProperty("spring.datasource.url"))) {
            errors.append("Database URL (DB_HOST/DB_PORT/DB_NAME) is required; ");
        }

        String origins = environment.getProperty("app.cors.allowed-origins", "");
        if (blank(origins)) {
            errors.append("APP_CORS_ALLOWED_ORIGINS is required; ");
        } else {
            for (String origin : origins.split(",")) {
                String trimmed = origin.trim();
                if (trimmed.isEmpty()) continue;
                if ("*".equals(trimmed)) {
                    errors.append("APP_CORS_ALLOWED_ORIGINS must not contain wildcard '*' in production; ");
                    continue;
                }
                try {
                    URI uri = URI.create(trimmed);
                    String scheme = uri.getScheme();
                    String host = uri.getHost();
                    boolean loopback = "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host) || "::1".equals(host);
                    if (!"https".equalsIgnoreCase(scheme) || loopback) {
                        errors.append("APP_CORS_ALLOWED_ORIGINS must contain verified https origins in production; ");
                    }
                } catch (IllegalArgumentException ex) {
                    errors.append("APP_CORS_ALLOWED_ORIGINS contains an invalid origin; ");
                }
            }
        }

        if (!environment.getProperty("app.security.cookie-secure", Boolean.class, true)) {
            errors.append("app.security.cookie-secure must be true in production; ");
        }
        if (environment.getProperty("app.security.trust-forwarded-headers", Boolean.class, false)) {
            errors.append("app.security.trust-forwarded-headers must be false unless explicitly reviewed; ");
        }

        if (errors.length() > 0) {
            throw new IllegalStateException("Invalid production configuration: " + errors.toString().trim());
        }
    }

    private static boolean blank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
