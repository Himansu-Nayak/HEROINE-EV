package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationEventRepository;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.testride.TestRideDtos;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase17BusinessIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private BookingOtpGrantService otpGrantService;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private NotificationEventRepository notificationRepository;

    private User createVerifiedCustomer(String email, String firstName) {
        return userRepository.findByNormalizedEmail(email.toLowerCase()).orElseGet(() -> {
            Role custRole = roleRepository.findByCode("CUSTOMER").orElseThrow();
            User u = new User();
            u.setFirstName(firstName);
            u.setLastName("Rider");
            u.setEmail(email);
            u.setNormalizedEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode("Kinetix#Pulse2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(custRole);
            return userRepository.saveAndFlush(u);
        });
    }

    private Cookie login(String email, String remoteAddr) throws Exception {
        Cookie c = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(remoteAddr); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Kinetix#Pulse2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(c);
        return c;
    }

    @Test
    void dealerNotFoundAndInvalidInquiryAreRejected() throws Exception {
        mockMvc.perform(get("/api/v1/dealers/nonexistent-studio"))
                .andExpect(status().isNotFound());

        var badInquiry = new CrmDtos.CreateInquiryRequest(
                "General", "A", "not-an-email", "123", "Bengaluru", "short"
        );
        mockMvc.perform(post("/api/v1/inquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badInquiry)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testRideRejectsPastDateAndDuplicates() throws Exception {
        String pastDate = LocalDate.now().minusDays(2).toString();
        String gPast = otpGrantService.issueGrantForTest("aarav.p17@heroine-ev.local", "TEST_RIDE", java.time.Instant.now().plusSeconds(600));
        var pastReq = new TestRideDtos.CreateTestRideRequest(
                "pulse-s", "Pulse S // Hyper Dual-Pack", "studio",
                "Bengaluru", "HEROINE Space Indiranagar (Demo Location)", "indiranagar",
                pastDate, "11:00 AM", "Aarav Test", "9876543211", "aarav.p17@heroine-ev.local", gPast
        );
        mockMvc.perform(post("/api/v1/test-rides")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pastReq)))
                .andExpect(status().isBadRequest());

        String futureDate = LocalDate.now().plusDays(5).toString();
        String g1 = otpGrantService.issueGrantForTest("aarav.p17@heroine-ev.local", "TEST_RIDE", java.time.Instant.now().plusSeconds(600));
        var validReq = new TestRideDtos.CreateTestRideRequest(
                "pulse-s", "Pulse S // Hyper Dual-Pack", "studio",
                "Bengaluru", "HEROINE Space Indiranagar (Demo Location)", "indiranagar",
                futureDate, "11:00 AM", "Aarav Test", "9876543211", "aarav.p17@heroine-ev.local", g1
        );
        mockMvc.perform(post("/api/v1/test-rides")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("SCHEDULED"));

        // Duplicate active test ride for same email + vehicle + date + time -> 409 Conflict
        String g2 = otpGrantService.issueGrantForTest("aarav.p17@heroine-ev.local", "TEST_RIDE", java.time.Instant.now().plusSeconds(600));
        var dupReq = new TestRideDtos.CreateTestRideRequest(
                "pulse-s", "Pulse S // Hyper Dual-Pack", "studio",
                "Bengaluru", "HEROINE Space Indiranagar (Demo Location)", "indiranagar",
                futureDate, "11:00 AM", "Aarav Test", "9876543211", "aarav.p17@heroine-ev.local", g2
        );
        mockMvc.perform(post("/api/v1/test-rides")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupReq)))
                .andExpect(status().isConflict());
    }

    @Test
    void concurrentReservationsPreventDuplicatesAndMaintainOwnership() throws Exception {
        createVerifiedCustomer("owner.a@heroine-ev.local", "OwnerA");
        createVerifiedCustomer("owner.b@heroine-ev.local", "OwnerB");

        Cookie cookieA = login("owner.a@heroine-ev.local", "10.0.17.1");
        Cookie cookieB = login("owner.b@heroine-ev.local", "10.0.17.2");

        var resReqA = new ReservationDtos.CreateReservationRequest(
                "apex-gt", "kinetic-green", "Bengaluru",
                "OwnerA Rider", "owner.a@heroine-ev.local", "9876543212"
        );

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Integer> task = () -> {
            String resGrant = otpGrantService.issueGrantForTest("owner.a@heroine-ev.local", "RESERVATION", java.time.Instant.now().plusSeconds(600));
            var req = new ReservationDtos.CreateReservationRequest(
                    "apex-gt", "kinetic-green", "Bengaluru",
                    "OwnerA Rider", "owner.a@heroine-ev.local", "9876543212", resGrant
            );
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/v1/reservations")
                            .cookie(cookieA)
                            .header("X-Requested-With", "HEROINE-EV")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(req)))
                    .andReturn().getResponse().getStatus();
        };

        Future<Integer> f1 = pool.submit(task);
        Future<Integer> f2 = pool.submit(task);
        ready.await();
        start.countDown();

        List<Integer> statuses = List.of(f1.get(), f2.get());
        pool.shutdown();

        assertTrue(statuses.contains(201), "Exactly one concurrent reservation should succeed: " + statuses);
        assertTrue(statuses.contains(409), "Second concurrent duplicate reservation should return 409: " + statuses);

        // Owner B cannot see Owner A's reservation and cannot access admin routes
        mockMvc.perform(get("/api/v1/account/reservations").cookie(cookieB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].fullName", not(hasItem("OwnerA Rider"))));

        mockMvc.perform(get("/api/v1/account/reservations").cookie(cookieA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].status").value("HELD"));

        mockMvc.perform(get("/api/v1/admin/leads").cookie(cookieB))
                .andExpect(status().isForbidden());

        // Verify notification outbox recorded PENDING event without marking it SENT
        List<NotificationEvent> events = notificationRepository.findTop50ByOrderByCreatedAtDesc();
        assertTrue(events.stream().anyMatch(e -> "RESERVATION_HELD".equals(e.getEventType())
                && "PENDING".equals(e.getStatus())
                && "owner.a@heroine-ev.local".equals(e.getRecipient())));
        assertEquals(0L, events.stream().filter(e -> "SENT".equals(e.getStatus())).count());
    }
}
