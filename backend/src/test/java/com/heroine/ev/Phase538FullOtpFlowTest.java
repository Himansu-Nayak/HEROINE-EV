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
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase538FullOtpFlowTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private DevEmailService devEmailService;

    @Test
    void devEmailServiceCannotActivateInProduction() {
        Profile profile = DevEmailService.class.getAnnotation(Profile.class);
        assertNotNull(profile, "DevEmailService must declare @Profile");
        var allowed = Arrays.asList(profile.value());
        assertTrue(allowed.contains("dev") && allowed.contains("test"));
        assertFalse(allowed.contains("prod") || allowed.contains("production"));
    }

    @Test
    void fullOtpRequestCaptureVerifySessionLogoutAndSuspendedAccountFlow() throws Exception {
        String activeEmail = "otp.full.p538@heroine-ev.local";
        String suspendedEmail = "otp.susp.p538@heroine-ev.local";
        Role custRole = roleRepository.findByCode("CUSTOMER").orElseThrow();

        User active = new User();
        active.setFirstName("Priya");
        active.setLastName("Dash");
        active.setEmail(activeEmail);
        active.setNormalizedEmail(activeEmail);
        active.setPasswordHash(passwordEncoder.encode("Odisha#Otp2026"));
        active.setStatus("ACTIVE");
        active.setEmailVerified(true);
        active.getRoles().add(custRole);
        userRepository.saveAndFlush(active);

        User suspended = new User();
        suspended.setFirstName("Blocked");
        suspended.setLastName("Rider");
        suspended.setEmail(suspendedEmail);
        suspended.setNormalizedEmail(suspendedEmail);
        suspended.setPasswordHash(passwordEncoder.encode("Odisha#Otp2026"));
        suspended.setStatus("SUSPENDED");
        suspended.setEmailVerified(true);
        suspended.getRoles().add(custRole);
        userRepository.saveAndFlush(suspended);

        devEmailService.clearOutbox();

        // Suspended account gets generic 200 OK but NO OTP email dispatched
        mockMvc.perform(post("/api/v1/auth/otp/request")
                        .with(req -> { req.setRemoteAddr("10.53.8.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginRequest(suspendedEmail))))
                .andExpect(status().isOk());
        assertTrue(devEmailService.getOutbox().stream()
                .noneMatch(m -> m.toEmail().equalsIgnoreCase(suspendedEmail) && "LOGIN_OTP".equals(m.type())));

        // Active account receives real backend-generated OTP in isolated test sink (never printed)
        mockMvc.perform(post("/api/v1/auth/otp/request")
                        .with(req -> { req.setRemoteAddr("10.53.8.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginRequest(activeEmail))))
                .andExpect(status().isOk());

        String capturedOtp = devEmailService.getOutbox().stream()
                .filter(m -> m.toEmail().equalsIgnoreCase(activeEmail) && "LOGIN_OTP".equals(m.type()))
                .map(DevEmailService.DevOutboxMessage::token)
                .findFirst()
                .orElseThrow(() -> new AssertionError("Expected LOGIN_OTP in DevEmailService outbox"));
        assertTrue(capturedOtp.matches("^\\d{6}$"));

        // Verify with captured OTP -> HttpOnly HEROINE_SESSION cookie
        Cookie sessionCookie = mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginVerifyRequest(activeEmail, capturedOtp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(activeEmail))
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(sessionCookie);
        assertTrue(sessionCookie.isHttpOnly());

        // Session persists on /auth/me
        mockMvc.perform(get("/api/v1/auth/me").cookie(sessionCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(activeEmail));

        // Replay rejected (single-use)
        mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .with(req -> { req.setRemoteAddr("10.53.8.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginVerifyRequest(activeEmail, capturedOtp))))
                .andExpect(status().isUnauthorized());

        // Logout revokes session
        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(sessionCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").cookie(sessionCookie))
                .andExpect(status().isUnauthorized());
    }
}
