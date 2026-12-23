package com.heroine.ev.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.response.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final SessionAuthFilter sessionAuthFilter;
    private final CsrfHeaderFilter csrfHeaderFilter;
    private final DemoIsolationFilter demoIsolationFilter;
    private final ObjectMapper objectMapper;

    public SecurityConfig(
            SessionAuthFilter sessionAuthFilter,
            CsrfHeaderFilter csrfHeaderFilter,
            DemoIsolationFilter demoIsolationFilter,
            ObjectMapper objectMapper
    ) {
        this.sessionAuthFilter = sessionAuthFilter;
        this.csrfHeaderFilter = csrfHeaderFilter;
        this.demoIsolationFilter = demoIsolationFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint((req, res, ex) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getOutputStream(),
                                    ApiResponse.error("UNAUTHORIZED", "Authentication required"));
                        })
                        .accessDeniedHandler((req, res, ex) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            objectMapper.writeValue(res.getOutputStream(),
                                    ApiResponse.error("FORBIDDEN", "Insufficient permissions"));
                        }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/vehicles/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/dealers/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/inquiries").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/test-rides").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/test-rides/pass/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/reservations").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/webhooks/notifications/**").permitAll()
                        .requestMatchers(
                                "/api/v1/auth/register",
                                "/api/v1/auth/login",
                                "/api/v1/auth/otp/request",
                                "/api/v1/auth/otp/verify",
                                "/api/v1/auth/verify-email",
                                "/api/v1/auth/resend-verification",
                                "/api/v1/auth/forgot-password",
                                "/api/v1/auth/reset-password",
                                "/api/v1/auth/accept-invitation",
                                "/api/v1/auth/bootstrap-owner",
                                "/api/v1/auth/logout"
                        ).permitAll()
                        .requestMatchers("/api/v1/admin/**").hasAnyRole("OWNER", "SUPER_ADMIN", "ADMIN", "DEALER_ADMIN")
                        .anyRequest().authenticated())
                .addFilterBefore(sessionAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(csrfHeaderFilter, SessionAuthFilter.class)
                .addFilterAfter(demoIsolationFilter, CsrfHeaderFilter.class);

        return http.build();
    }
}
