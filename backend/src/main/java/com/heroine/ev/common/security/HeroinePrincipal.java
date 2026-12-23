package com.heroine.ev.common.security;

import java.util.Set;
import java.util.UUID;

public record HeroinePrincipal(
        UUID userId,
        UUID sessionId,
        String email,
        Set<String> roles,
        Set<String> permissions,
        boolean demo
) {
    public HeroinePrincipal(
            UUID userId,
            UUID sessionId,
            String email,
            Set<String> roles,
            Set<String> permissions
    ) {
        this(userId, sessionId, email, roles, permissions, false);
    }
}
