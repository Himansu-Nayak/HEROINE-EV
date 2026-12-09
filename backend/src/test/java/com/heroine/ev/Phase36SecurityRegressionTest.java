package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.AuthService;
import com.heroine.ev.identity.PasswordResetToken;
import com.heroine.ev.identity.PasswordResetTokenRepository;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.DevEmailService;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationEventRepository;
import com.heroine.ev.notification.NotificationEventService;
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

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.notifications.webhook-secret=p36_webhook_secret_test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase36SecurityRegressionTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private DevEmailService devEmailService;
    @Autowired private PasswordResetTokenRepository resetTokenRepository;
    @Autowired private NotificationEventService notificationEventService;
    @Autowired private NotificationEventRepository notificationEventRepository;

    @BeforeEach
    void setup() {
        devEmailService.clearOutbox();
    }

    @Test
    void suspendedUserCannotReactivateViaRepeatedFailedLogins() throws Exception {
        Role customerRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
        User u = new User();
        u.setFirstName("Susp");
        u.setLastName("User");
        u.setEmail("susp.p36@heroine-ev.local");
        u.setNormalizedEmail("susp.p36@heroine-ev.local");
        u.setPasswordHash(passwordEncoder.encode("StrongPass#2026"));
        u.setStatus("SUSPENDED");
        u.setEmailVerified(true);
        u.setPasswordChangedAt(Instant.now());
        u.getRoles().add(customerRole);
        userRepository.save(u);

        for (int i = 0; i < 6; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new AuthDtos.LoginRequest("susp.p36@heroine-ev.local", "WrongPass#1"))))
                    .andExpect(status().isUnauthorized());
        }

        User reloaded = userRepository.findByNormalizedEmail("susp.p36@heroine-ev.local").orElseThrow();
        assertEquals("SUSPENDED", reloaded.getStatus());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthDtos.LoginRequest("susp.p36@heroine-ev.local", "StrongPass#2026"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void dealerAdminCannotUpdatePlatformUserStatus() throws Exception {
        Role dealerAdminRole = roleRepository.findByCode("DEALER_ADMIN").orElseThrow();
        Role customerRole = roleRepository.findByCode("CUSTOMER").orElseThrow();

        User dealerAdmin = new User();
        dealerAdmin.setFirstName("Dealer");
        dealerAdmin.setLastName("Admin");
        dealerAdmin.setEmail("dealer.p36@heroine-ev.local");
        dealerAdmin.setNormalizedEmail("dealer.p36@heroine-ev.local");
        dealerAdmin.setPasswordHash(passwordEncoder.encode("StrongPass#2026"));
        dealerAdmin.setStatus("ACTIVE");
        dealerAdmin.setEmailVerified(true);
        dealerAdmin.setPasswordChangedAt(Instant.now());
        dealerAdmin.getRoles().add(dealerAdminRole);
        userRepository.save(dealerAdmin);

        User target = new User();
        target.setFirstName("Target");
        target.setLastName("Cust");
        target.setEmail("target.p36@heroine-ev.local");
        target.setNormalizedEmail("target.p36@heroine-ev.local");
        target.setPasswordHash(passwordEncoder.encode("StrongPass#2026"));
        target.setStatus("ACTIVE");
        target.setEmailVerified(true);
        target.setPasswordChangedAt(Instant.now());
        target.getRoles().add(customerRole);
        target = userRepository.save(target);

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthDtos.LoginRequest("dealer.p36@heroine-ev.local", "StrongPass#2026"))))
                .andExpect(status().isOk())
                .andReturn();

        Cookie sessionCookie = loginRes.getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(sessionCookie);

        mockMvc.perform(patch("/api/v1/admin/users/" + target.getId() + "/status")
                        .cookie(sessionCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SUSPENDED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void verifyEmailQueuesWelcomeEventOnceAndResetInvalidatesAllTokens() throws Exception {
        var reg = new AuthDtos.RegisterRequest("Mira", "Sahu", "mira.p36@heroine-ev.local", null, "StrongPass#2026", true);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        var emailMsg = devEmailService.getOutbox().stream()
                .filter(m -> "VERIFY_EMAIL".equals(m.type()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.VerifyEmailRequest(emailMsg.token()))))
                .andExpect(status().isOk());

        User verifiedUser = userRepository.findByNormalizedEmail("mira.p36@heroine-ev.local").orElseThrow();
        assertEquals("ACTIVE", verifiedUser.getStatus());

        long welcomeCount = notificationEventRepository.findAll().stream()
                .filter(e -> "WELCOME_EMAIL".equals(e.getEventType()) && verifiedUser.getId().toString().equals(e.getEntityId()))
                .count();
        assertEquals(1, welcomeCount);

        // Request two reset tokens, use one, verify the other is invalidated too
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"mira.p36@heroine-ev.local\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"mira.p36@heroine-ev.local\"}"))
                .andExpect(status().isOk());

        var resets = devEmailService.getOutbox().stream()
                .filter(m -> "PASSWORD_RESET".equals(m.type()))
                .toList();
        assertEquals(2, resets.size());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthDtos.ResetPasswordRequest(resets.get(0).token(), "NewStrongPass#2027"))))
                .andExpect(status().isOk());

        // Second reset token must now fail
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AuthDtos.ResetPasswordRequest(resets.get(1).token(), "AnotherPass#2028"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void webhookRejectsChannelMismatch() throws Exception {
        String msgId = "msg_p36_" + UUID.randomUUID();
        NotificationEvent ev = notificationEventService.queue(
                "TEST_RIDE_BOOKED", "EMAIL", "chan.p36@heroine-ev.local", "TEST_RIDE", "HRN-P36", "{}"
        );
        ev.setProviderMessageId(msgId);
        ev.setStatus("SENT");
        notificationEventRepository.save(ev);

        String body = "{\"providerMessageId\":\"" + msgId + "\",\"status\":\"DELIVERED\"}";
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("p36_webhook_secret_test".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));

        mockMvc.perform(post("/api/v1/webhooks/notifications/sms")
                        .header("X-Webhook-Signature", sig)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ignored_channel_mismatch"));

        NotificationEvent unchanged = notificationEventRepository.findByProviderMessageId(msgId).orElseThrow();
        assertEquals("SENT", unchanged.getStatus());
    }
}
