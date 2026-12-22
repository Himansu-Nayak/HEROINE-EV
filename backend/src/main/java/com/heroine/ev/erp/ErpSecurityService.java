package com.heroine.ev.erp;

import com.heroine.ev.common.security.HeroinePrincipal;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class ErpSecurityService {

    private final JdbcTemplate jdbc;

    public ErpSecurityService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public HeroinePrincipal requirePrincipal(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof HeroinePrincipal hp)) {
            throw new AccessDeniedException("Authentication required");
        }
        return hp;
    }

    public UUID getDistributorIdForUser(UUID userId) {
        List<UUID> ids = jdbc.query(
                "SELECT distributor_id FROM distributor_users WHERE user_id = ? AND active = TRUE",
                (rs, rowNum) -> UUID.fromString(rs.getString("distributor_id")),
                userId
        );
        if (ids.isEmpty()) {
            throw new AccessDeniedException("No active distributor territory assigned to this account");
        }
        return ids.get(0);
    }
}
