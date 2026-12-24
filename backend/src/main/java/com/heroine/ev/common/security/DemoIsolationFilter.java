package com.heroine.ev.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.response.ApiResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Centralized, fail-closed security boundary for demo identities ({@code principal.demo() == true}).
 * Any authenticated demo session is strictly restricted to auth lifecycle, public catalog reads,
 * and explicitly isolated demo-workspace endpoints. All other production endpoints return 403.
 */
@Component
public class DemoIsolationFilter extends OncePerRequestFilter {

    private final ObjectMapper objectMapper;

    public DemoIsolationFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof HeroinePrincipal principal && principal.demo()) {
            String path = request.getRequestURI();
            String method = request.getMethod();
            if (!isDemoAllowedPath(method, path)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                objectMapper.writeValue(
                        response.getOutputStream(),
                        ApiResponse.error(
                                "DEMO_ISOLATION_VIOLATION",
                                "Demo accounts cannot access or mutate production endpoints"
                        )
                );
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean isDemoAllowedPath(String method, String path) {
        if ("OPTIONS".equalsIgnoreCase(method)) return true;
        if ("/actuator/health".equals(path)) return true;

        // Auth lifecycle & session inspection
        if ("/api/v1/auth/me".equals(path)
                || "/api/v1/auth/sessions".equals(path)
                || "/api/v1/auth/logout".equals(path)
                || "/api/v1/auth/logout-all".equals(path)) {
            return true;
        }

        // Public read-only catalog
        if ("GET".equalsIgnoreCase(method)
                && (path.startsWith("/api/v1/vehicles") || path.startsWith("/api/v1/dealers"))) {
            return true;
        }

        // Phase 57.2: production-backed procurement/GRN/invoice endpoints have no demo_workspace backing yet; fail closed (403)
        if (path.startsWith("/api/v1/erp/procurement/")) {
            return false;
        }

        // Isolated ERP sandbox (all controllers delegate to DemoWorkspaceService -> demo_workspace schema)
        if (path.startsWith("/api/v1/erp/")) {
            return true;
        }

        // Isolated Admin sandbox endpoints (strictly backed by demo_workspace schema)
        if ("/api/v1/admin/dashboard/summary".equals(path)
                || "/api/v1/admin/staff".equals(path)
                || "/api/v1/admin/users".equals(path)
                || "/api/v1/admin/roles".equals(path)
                || "/api/v1/admin/audit-logs".equals(path)
                || "/api/v1/admin/audit-logs/paged".equals(path)
                || path.startsWith("/api/v1/admin/leads")
                || path.startsWith("/api/v1/admin/dealers")
                || path.startsWith("/api/v1/admin/test-rides")
                || path.startsWith("/api/v1/admin/reservations")) {
            return true;
        }

        // Isolated Customer demo self-service reads
        if ("GET".equalsIgnoreCase(method)
                && ("/api/v1/account/profile".equals(path)
                || "/api/v1/account/reservations".equals(path)
                || "/api/v1/account/test-rides".equals(path))) {
            return true;
        }

        return false;
    }
}
