package com.heroine.ev.common.security;

import java.util.Set;
import java.util.UUID;

public record HeroinePrincipal(
        UUID userId,
        UUID sessionId,
        String email,
        Set<String> roles,
        Set<String> permissions
) {}
