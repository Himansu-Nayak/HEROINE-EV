package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.NotificationDeliveryResult;
import com.heroine.ev.notification.NotificationDispatcher;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationEventRepository;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.notification.NotificationMetricsService;
import com.heroine.ev.notification.NotificationProvider;
import com.heroine.ev.notification.NotificationTemplateService;
import com.heroine.ev.notification.NotificationWebhookController;
import com.heroine.ev.notification.NotificationWorker;
import com.heroine.ev.reservation.Reservation;
import com.heroine.ev.reservation.ReservationExpiryScheduler;
import com.heroine.ev.reservation.ReservationRepository;
import com.heroine.ev.vehicle.VehicleRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.notifications.webhook-secret=test-webhook-secret-p19"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase19NotificationAndAutomationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private NotificationEventService notificationService;
    @Autowired private NotificationEventRepository notificationRepository;
    @Autowired private NotificationTemplateService templateService;
    @Autowired private NotificationMetricsService metricsService;
    @Autowired private NotificationWorker worker;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private ReservationExpiryScheduler expiryScheduler;
    @Autowired private VehicleRepository vehicleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private User ensureUser(String email, String roleCode) {
        return userRepository.findByNormalizedEmail(email.toLowerCase()).orElseGet(() -> {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName("P19");
            u.setLastName("User");
            u.setEmail(email);
            u.setNormalizedEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode("P19#Secure2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(role);
            return userRepository.saveAndFlush(u);
        });
    }

    private Cookie login(String email, String ip) throws Exception {
        Cookie c = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "P19#Secure2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(c);
        return c;
    }

    @Test
    void idempotencyUnconfiguredProviderAndRetryBackoffWorkSafely() {
        NotificationEvent first = notificationService.queueWithIdempotency(
                "INQUIRY_RECEIVED", "EMAIL", "p19.idem@heroine-ev.local",
                "CRM_LEAD", "lead-p19", "{\"topic\":\"Test\"}", "IDEM-P19-1"
        );
        NotificationEvent dup = notificationService.queueWithIdempotency(
                "INQUIRY_RECEIVED", "EMAIL", "p19.idem@heroine-ev.local",
                "CRM_LEAD", "lead-p19", "{\"topic\":\"Test\"}", "IDEM-P19-1"
        );
        assertEquals(first.getId(), dup.getId());

        // Default worker with unconfigured SMTP marks event NOT_CONFIGURED (never fake DELIVERED)
        worker.processBatch(25);
        NotificationEvent afterDefault = notificationRepository.findById(first.getId()).orElseThrow();
        assertEquals("NOT_CONFIGURED", afterDefault.getStatus());

        // Mock retryable failure -> FAILED with nextRetryAt, then DEAD_LETTER at maxAttempts
        NotificationProvider failingProvider = new NotificationProvider() {
            @Override public String channel() { return "EMAIL"; }
            @Override public boolean isConfigured() { return true; }
            @Override public NotificationDeliveryResult send(NotificationEvent e, NotificationTemplateService.RenderedTemplate t) {
                return NotificationDeliveryResult.retryableFailure("MOCK_SMTP", "421 Try again");
            }
        };
        NotificationDispatcher mockDispatcher = new NotificationDispatcher(
                notificationRepository, templateService, metricsService, List.of(failingProvider)
        );

        NotificationEvent retryEv = notificationService.queueWithIdempotency(
                "TEST_RIDE_BOOKED", "EMAIL", "p19.retry@heroine-ev.local",
                "TEST_RIDE", "HRN-1901-PUL", "{\"passCode\":\"HRN-1901-PUL\"}", "IDEM-P19-RETRY"
        );
        retryEv.setMaxAttempts(2);
        retryEv.setStatus("PROCESSING");
        notificationRepository.saveAndFlush(retryEv);

        mockDispatcher.dispatchClaimed(retryEv.getId());
        NotificationEvent afterFirstFail = notificationRepository.findById(retryEv.getId()).orElseThrow();
        assertEquals("FAILED", afterFirstFail.getStatus());
        assertEquals(1, afterFirstFail.getAttemptCount());
        assertNotNull(afterFirstFail.getNextRetryAt());

        afterFirstFail.setStatus("PROCESSING");
        notificationRepository.saveAndFlush(afterFirstFail);
        mockDispatcher.dispatchClaimed(retryEv.getId());
        NotificationEvent afterMaxFail = notificationRepository.findById(retryEv.getId()).orElseThrow();
        assertEquals("DEAD_LETTER", afterMaxFail.getStatus());
        assertEquals(2, afterMaxFail.getAttemptCount());
    }

    @Test
    void webhookAuthAndAutomaticReservationExpiryWorkSafely() throws Exception {
        // Webhook rejects invalid signature
        String body = "{\"providerMessageId\":\"msg-p19-1\",\"status\":\"DELIVERED\"}";
        mockMvc.perform(post("/api/v1/webhooks/notifications/smtp")
                        .header("X-Webhook-Signature", "bad-sig")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());

        NotificationEvent ev = notificationService.queue(
                "RESERVATION_HELD", "EMAIL", "p19.wh@heroine-ev.local",
                "RESERVATION", "RES-190001", "{\"reservationCode\":\"RES-190001\"}"
        );
        ev.setProviderMessageId("msg-p19-1");
        ev.setStatus("SENT");
        notificationRepository.saveAndFlush(ev);

        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("test-webhook-secret-p19".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));

        mockMvc.perform(post("/api/v1/webhooks/notifications/smtp")
                        .header("X-Webhook-Signature", sig)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DELIVERED"));

        // Reservation expiry: overdue HELD expires, CONFIRMED does NOT expire
        var vehicle = vehicleRepository.findBySlugAndActiveTrue("pulse-s").orElseThrow();

        Reservation overdueHeld = new Reservation();
        overdueHeld.setReservationCode("RES-EXP-" + UUID.randomUUID().toString().substring(0, 6));
        overdueHeld.setVehicle(vehicle);
        overdueHeld.setColorwaySlug("obsidian-matte");
        overdueHeld.setCity("Bengaluru");
        overdueHeld.setFullName("Overdue Hold");
        overdueHeld.setEmail("overdue.p19@heroine-ev.local");
        overdueHeld.setPhone("9876543299");
        overdueHeld.setStatus("HELD");
        overdueHeld.setHoldExpiresAt(Instant.now().minus(2, ChronoUnit.HOURS));
        reservationRepository.saveAndFlush(overdueHeld);

        Reservation confirmedOld = new Reservation();
        confirmedOld.setReservationCode("RES-CNF-" + UUID.randomUUID().toString().substring(0, 6));
        confirmedOld.setVehicle(vehicle);
        confirmedOld.setColorwaySlug("obsidian-matte");
        confirmedOld.setCity("Bengaluru");
        confirmedOld.setFullName("Confirmed Hold");
        confirmedOld.setEmail("confirmed.p19@heroine-ev.local");
        confirmedOld.setPhone("9876543298");
        confirmedOld.setStatus("CONFIRMED");
        confirmedOld.setHoldExpiresAt(Instant.now().minus(5, ChronoUnit.HOURS));
        reservationRepository.saveAndFlush(confirmedOld);

        expiryScheduler.expireOverdueHolds();

        assertEquals("EXPIRED", reservationRepository.findById(overdueHeld.getId()).orElseThrow().getStatus());
        assertEquals("CONFIRMED", reservationRepository.findById(confirmedOld.getId()).orElseThrow().getStatus());
        assertTrue(notificationRepository.findByIdempotencyKey("RES_EXPIRED:" + overdueHeld.getReservationCode()).isPresent());
    }

    @Test
    void customerPreferencesAndMetricsRbacAreEnforced() throws Exception {
        ensureUser("cust.p19@heroine-ev.local", "CUSTOMER");
        ensureUser("admin.p19@heroine-ev.local", "ADMIN");

        Cookie custCookie = login("cust.p19@heroine-ev.local", "10.0.19.1");
        Cookie adminCookie = login("admin.p19@heroine-ev.local", "10.0.19.2");

        mockMvc.perform(get("/api/v1/account/preferences")).andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/v1/account/preferences")
                        .cookie(custCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"emailUpdates\":true,\"whatsappUpdates\":true,\"smsUpdates\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.whatsappUpdates").value(true))
                .andExpect(jsonPath("$.data.essentialTransactional").value(true));

        mockMvc.perform(get("/api/v1/admin/notifications/metrics").cookie(custCookie))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/notifications/metrics").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.providerConfigured.EMAIL").value(false))
                .andExpect(jsonPath("$.data.providerConfigured.WHATSAPP").value(false))
                .andExpect(jsonPath("$.data.providerConfigured.SMS").value(false));
    }
}
