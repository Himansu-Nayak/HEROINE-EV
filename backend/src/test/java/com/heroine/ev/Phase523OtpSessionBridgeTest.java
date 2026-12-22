package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.identity.VerificationToken;
import com.heroine.ev.identity.VerificationTokenRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase523OtpSessionBridgeTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private VerificationTokenRepository verificationTokenRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void otpRequestAndVerifyBridgeIssuesHttpOnlySessionWithSingleUseAndRoleSeparation() throws Exception {
        String email = "otp.bridge.p523@heroine-ev.local";
        Role custRole = roleRepository.findByCode("CUSTOMER").orElseThrow();

        User user = new User();
        user.setFirstName("Subham");
        user.setLastName("Dash");
        user.setEmail(email);
        user.setNormalizedEmail(email);
        user.setPasswordHash(passwordEncoder.encode("Odisha#Secure2026"));
        user.setStatus("ACTIVE");
        user.setEmailVerified(true);
        user.getRoles().add(custRole);
        user = userRepository.saveAndFlush(user);

        // Generic enumeration-safe response for both known & unknown emails
        mockMvc.perform(post("/api/v1/auth/otp/request")
                        .with(req -> { req.setRemoteAddr("10.52.3.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginRequest(email))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/otp/request")
                        .with(req -> { req.setRemoteAddr("10.52.3.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginRequest("nobody.p523@heroine-ev.local"))))
                .andExpect(status().isOk());

        // Invalid OTP rejected
        mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .with(req -> { req.setRemoteAddr("10.52.3.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginVerifyRequest(email, "000000"))))
                .andExpect(status().isUnauthorized());

        // Seed a test-only known scoped hash to verify end-to-end session issuance without logging OTPs in prod
        String testOtp = "482917";
        VerificationToken vt = new VerificationToken();
        vt.setUser(user);
        vt.setTokenHash(TokenHashUtil.sha256Hex("OTP_LOGIN:" + email + ":" + testOtp));
        vt.setExpiresAt(Instant.now().plus(Duration.ofMinutes(10)));
        verificationTokenRepository.saveAndFlush(vt);

        // Verify valid OTP -> sets HttpOnly HEROINE_SESSION cookie
        Cookie sessionCookie = mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginVerifyRequest(email, testOtp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(email))
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);

        assertNotNull(sessionCookie);
        assertTrue(sessionCookie.isHttpOnly());

        // Replaying the same OTP fails (single-use)
        mockMvc.perform(post("/api/v1/auth/otp/verify")
                        .with(req -> { req.setRemoteAddr("10.52.3.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.OtpLoginVerifyRequest(email, testOtp))))
                .andExpect(status().isUnauthorized());

        // Session works on /me
        mockMvc.perform(get("/api/v1/auth/me").cookie(sessionCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(email));

        // Customer OTP session is denied admin access (role separation)
        mockMvc.perform(get("/api/v1/admin/users").cookie(sessionCookie))
                .andExpect(status().isForbidden());

        // Logout revokes session
        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(sessionCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/auth/me").cookie(sessionCookie))
                .andExpect(status().isUnauthorized());
    }
}
