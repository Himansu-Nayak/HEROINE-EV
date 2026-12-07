package com.heroine.ev.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.config.AppCorsProperties;
import com.heroine.ev.common.response.ApiResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

@Component
public class CsrfHeaderFilter extends OncePerRequestFilter {

    public static final String CSRF_HEADER = "X-Requested-With";
    public static final String CSRF_VALUE = "HEROINE-EV";
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    private final AppCorsProperties corsProperties;
    private final ObjectMapper objectMapper;

    public CsrfHeaderFilter(AppCorsProperties corsProperties, ObjectMapper objectMapper) {
        this.corsProperties = corsProperties;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (SAFE_METHODS.contains(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        boolean hasSessionCookie = hasCookie(request, SessionAuthFilter.SESSION_COOKIE);
        String path = request.getRequestURI();
        boolean isStateChangingProtected = hasSessionCookie
                || path.startsWith("/api/v1/account")
                || path.startsWith("/api/v1/admin")
                || path.equals("/api/v1/auth/logout")
                || path.equals("/api/v1/auth/logout-all");

        if (isStateChangingProtected) {
            String headerVal = request.getHeader(CSRF_HEADER);
            String origin = request.getHeader("Origin");
            boolean originAllowed = origin == null || corsProperties.allowedOrigins().contains(origin);

            if (!CSRF_VALUE.equals(headerVal) || !originAllowed) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                objectMapper.writeValue(
                        response.getOutputStream(),
                        ApiResponse.error("CSRF_FAILED", "Missing or invalid anti-CSRF header or origin")
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean hasCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return false;
        for (Cookie c : cookies) {
            if (name.equals(c.getName()) && c.getValue() != null && !c.getValue().isBlank()) {
                return true;
            }
        }
        return false;
    }
}
