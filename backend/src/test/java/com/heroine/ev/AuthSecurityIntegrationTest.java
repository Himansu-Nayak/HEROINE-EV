package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.DevEmailService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthSecurityIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private DevEmailService devEmailService;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setup() {
        devEmailService.clearOutbox();
    }

    @Test
    void fullRegistrationVerificationLoginProfileAndLogoutLifecycle() throws Exception {
        String email = "Aarav.Auth@Heroine-Ev.local";
        var reg = new AuthDtos.RegisterRequest("Aarav", "Mehta", email, "9876543210", "Kinetix#Pulse2026", true);

        // 1. Register
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));

        // 2. Duplicate normalized email returns identical 201 without creating a duplicate account
        long countBeforeDup = userRepository.count();
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthDtos.RegisterRequest("Aarav", "Mehta", "aarav.auth@heroine-ev.local", null, "Kinetix#Pulse2026", true))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true));
        assertEquals(countBeforeDup, userRepository.count());

        // 3. Unverified login blocked with generic message
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Kinetix#Pulse2026"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.message").value("Invalid email or password"));

        // 4. Verify email via single-use token
        String verifyToken = devEmailService.getOutbox().stream()
                .filter(m -> m.type().equals("VERIFY_EMAIL"))
                .findFirst().orElseThrow().token();

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.VerifyEmailRequest(verifyToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // Reusing verification token fails
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.VerifyEmailRequest(verifyToken))))
                .andExpect(status().isBadRequest());

        // 5. Login sets HttpOnly cookie
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Kinetix#Pulse2026"))))
                .andExpect(status().isOk())
                .andExpect(header().string("Set-Cookie", containsString("HttpOnly")))
                .andExpect(jsonPath("$.data.roles[0]").value("CUSTOMER"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist())
                .andReturn();

        Cookie sessionCookie = loginRes.getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(sessionCookie);

        // 6. Access own profile & RBAC deny admin
        mockMvc.perform(get("/api/v1/account/profile").cookie(sessionCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Aarav Mehta"));

        mockMvc.perform(put("/api/v1/account/profile").cookie(sessionCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Aarav\",\"lastName\":\"Mehta\",\"phone\":\"9876543211\",\"preferredCity\":\"Bengaluru\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.preferredCity").value("Bengaluru"));

        mockMvc.perform(get("/api/v1/admin/users").cookie(sessionCookie))
                .andExpect(status().isForbidden());

        // 7. Logout revokes session
        mockMvc.perform(post("/api/v1/auth/logout").cookie(sessionCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/auth/me").cookie(sessionCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unauthenticatedRequestsAndAdminRbacAreEnforced() throws Exception {
        mockMvc.perform(get("/api/v1/account/profile")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/users")).andExpect(status().isUnauthorized());

        // Seed an ADMIN user directly for RBAC test
        Role adminRole = roleRepository.findByCode("ADMIN").orElseThrow();
        User admin = new User();
        admin.setFirstName("Ops");
        admin.setLastName("Admin");
        admin.setEmail("ops.admin@heroine-ev.local");
        admin.setNormalizedEmail("ops.admin@heroine-ev.local");
        admin.setPasswordHash(passwordEncoder.encode("Admin#Secure2026"));
        admin.setStatus("ACTIVE");
        admin.setEmailVerified(true);
        admin.setPasswordChangedAt(Instant.now());
        admin.getRoles().add(adminRole);
        userRepository.saveAndFlush(admin);

        MvcResult adminLogin = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("ops.admin@heroine-ev.local", "Admin#Secure2026"))))
                .andExpect(status().isOk())
                .andReturn();
        Cookie adminCookie = adminLogin.getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(adminCookie);

        mockMvc.perform(get("/api/v1/admin/users").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void passwordResetRevokesSessionsAndPreventsReplayAndLockoutWorks() throws Exception {
        String email = "reset.user@heroine-ev.local";
        Role customerRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
        User u = new User();
        u.setFirstName("Reset");
        u.setLastName("User");
        u.setEmail(email);
        u.setNormalizedEmail(email);
        u.setPasswordHash(passwordEncoder.encode("Initial#Pass2026"));
        u.setStatus("ACTIVE");
        u.setEmailVerified(true);
        u.getRoles().add(customerRole);
        userRepository.saveAndFlush(u);

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Initial#Pass2026"))))
                .andExpect(status().isOk())
                .andReturn();
        Cookie oldCookie = loginRes.getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);

        // Forgot password returns generic message for both existing and non-existing emails
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nobody@heroine-ev.local\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isOk());

        String resetToken = devEmailService.getOutbox().stream()
                .filter(m -> m.type().equals("PASSWORD_RESET"))
                .findFirst().orElseThrow().token();

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.ResetPasswordRequest(resetToken, "Updated#Pass2026"))))
                .andExpect(status().isOk());

        // Old session revoked
        mockMvc.perform(get("/api/v1/auth/me").cookie(oldCookie))
                .andExpect(status().isUnauthorized());

        // Reset token cannot be replayed
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.ResetPasswordRequest(resetToken, "Another#Pass2026"))))
                .andExpect(status().isBadRequest());

        // 5 failed logins lock account
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "WrongPass123"))))
                    .andExpect(status().isUnauthorized());
        }
        User locked = userRepository.findByNormalizedEmail(email).orElseThrow();
        assertEquals("LOCKED", locked.getStatus());
        assertTrue(locked.getFailedLoginAttempts() >= 5);
    }
}
