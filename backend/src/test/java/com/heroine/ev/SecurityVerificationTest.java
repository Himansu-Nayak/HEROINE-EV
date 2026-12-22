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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityVerificationTest {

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
    void csrfBlocksMissingHeaderAndUntrustedOrigin() throws Exception {
        Role customerRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
        String email = "csrf.user@heroine-ev.local";
        User u = new User();
        u.setFirstName("Csrf");
        u.setLastName("User");
        u.setEmail(email);
        u.setNormalizedEmail(email);
        u.setPasswordHash(passwordEncoder.encode("Kinetix#Pulse2026"));
        u.setStatus("ACTIVE");
        u.setEmailVerified(true);
        u.getRoles().add(customerRole);
        userRepository.saveAndFlush(u);

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Kinetix#Pulse2026"))))
                .andExpect(status().isOk())
                .andReturn();
        Cookie cookie = loginRes.getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(cookie);

        // Missing X-Requested-With -> 403 CSRF_FAILED
        mockMvc.perform(put("/api/v1/account/profile").cookie(cookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Csrf\",\"lastName\":\"Hack\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("CSRF_FAILED"));

        // Untrusted Origin even with X-Requested-With -> 403 CSRF_FAILED
        mockMvc.perform(post("/api/v1/auth/logout").cookie(cookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .header("Origin", "https://evil.example.com"))
                .andExpect(status().isForbidden());
    }

    @Test
    void privilegeEscalationPayloadAndCrossTokenUseAreRejected() throws Exception {
        String email = "escalate@heroine-ev.local";
        String maliciousPayload = """
                {
                  "firstName": "Esc",
                  "lastName": "Alate",
                  "email": "%s",
                  "password": "Kinetix#Pulse2026",
                  "acceptTerms": true,
                  "roles": ["ADMIN", "ROLE_SUPER_ADMIN"],
                  "status": "ACTIVE",
                  "emailVerified": true
                }
                """.formatted(email);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(maliciousPayload))
                .andExpect(status().isCreated());

        User created = userRepository.findWithRolesByNormalizedEmail(email).orElseThrow();
        assertEquals("PENDING_VERIFICATION", created.getStatus());
        assertFalse(created.isEmailVerified());
        assertEquals(1, created.getRoles().size());
        assertEquals("CUSTOMER", created.getRoles().iterator().next().getCode());

        // Verification token cannot be used for password reset
        String verifyToken = devEmailService.getOutbox().stream()
                .filter(m -> m.type().equals("VERIFY_EMAIL"))
                .findFirst().orElseThrow().token();

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.ResetPasswordRequest(verifyToken, "NewPass#2026"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCannotDisableSelfAndDisablingUserRevokesSessions() throws Exception {
        Role adminRole = roleRepository.findByCode("ADMIN").orElseThrow();
        Role customerRole = roleRepository.findByCode("CUSTOMER").orElseThrow();

        User admin = new User();
        admin.setFirstName("Sec");
        admin.setLastName("Admin");
        admin.setEmail("sec.admin@heroine-ev.local");
        admin.setNormalizedEmail("sec.admin@heroine-ev.local");
        admin.setPasswordHash(passwordEncoder.encode("Admin#Secure2026"));
        admin.setStatus("ACTIVE");
        admin.setEmailVerified(true);
        admin.setPasswordChangedAt(Instant.now());
        admin.getRoles().add(adminRole);
        admin = userRepository.saveAndFlush(admin);

        User target = new User();
        target.setFirstName("Target");
        target.setLastName("User");
        target.setEmail("target.user@heroine-ev.local");
        target.setNormalizedEmail("target.user@heroine-ev.local");
        target.setPasswordHash(passwordEncoder.encode("Kinetix#Pulse2026"));
        target.setStatus("ACTIVE");
        target.setEmailVerified(true);
        target.getRoles().add(customerRole);
        target = userRepository.saveAndFlush(target);

        Cookie targetCookie = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("target.user@heroine-ev.local", "Kinetix#Pulse2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);

        Cookie adminCookie = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("sec.admin@heroine-ev.local", "Admin#Secure2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);

        // Admin self-disable blocked
        mockMvc.perform(patch("/api/v1/admin/users/" + admin.getId() + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DISABLED\"}"))
                .andExpect(status().isBadRequest());

        // Admin disables target -> target's active session is immediately revoked
        mockMvc.perform(patch("/api/v1/admin/users/" + target.getId() + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DISABLED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/auth/me").cookie(targetCookie))
                .andExpect(status().isUnauthorized());
    }
}
