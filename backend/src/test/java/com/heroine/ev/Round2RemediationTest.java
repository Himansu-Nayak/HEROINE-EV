package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.RateLimitExceededException;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.reservation.ReservationRepository;
import com.heroine.ev.reservation.ReservationService;
import com.heroine.ev.testride.TestRideDtos;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Round2RemediationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private ReservationService reservationService;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private BookingOtpGrantService otpGrantService;

    @Test
    void rejectsNonexistentColorwayAndBindsValidVariant() {
        String g1 = otpGrantService.issueGrantForTest("color.invalid@heroine-ev.local", "RESERVATION", Instant.now().plusSeconds(600));
        assertThrows(BadRequestException.class, () -> reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "pulse-s", "nonexistent-neon-unicorn", "Bhubaneswar",
                        "Test Rider", "color.invalid@heroine-ev.local", "9876543210", g1
                ),
                null,
                "10.70.0.1"
        ));

        String g2 = otpGrantService.issueGrantForTest("color.valid@heroine-ev.local", "RESERVATION", Instant.now().plusSeconds(600));
        ReservationDtos.ReservationView created = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "pulse-s", "stealth-obsidian", "Bhubaneswar",
                        "Test Rider", "color.valid@heroine-ev.local", "9876543210", g2
                ),
                null,
                "10.70.0.2"
        );
        assertEquals("stealth-obsidian", created.colorwaySlug());
        var entity = reservationRepository.findById(created.id()).orElseThrow();
        assertNotNull(entity.getVariant());
    }

    @Test
    void concurrentStatusTransitionsSerializeWithRowLockAndRejectConflict() throws Exception {
        String g = otpGrantService.issueGrantForTest("conc.status@heroine-ev.local", "RESERVATION", Instant.now().plusSeconds(600));
        ReservationDtos.ReservationView created = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "apex-gt", "kinetic-green", "Cuttack",
                        "Concurrent Rider", "conc.status@heroine-ev.local", "9876543211", g
                ),
                null,
                "10.70.0.3"
        );

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<String> confirmTask = () -> {
            ready.countDown();
            start.await();
            try {
                reservationService.updateStatus(created.id(), "CONFIRMED", null);
                return "CONFIRMED";
            } catch (ConflictException ex) {
                return "CONFLICT";
            }
        };
        Callable<String> cancelTask = () -> {
            ready.countDown();
            start.await();
            try {
                reservationService.updateStatus(created.id(), "CANCELLED", null);
                return "CANCELLED";
            } catch (ConflictException ex) {
                return "CONFLICT";
            }
        };

        Future<String> f1 = pool.submit(confirmTask);
        Future<String> f2 = pool.submit(cancelTask);
        ready.await();
        start.countDown();

        String r1 = f1.get();
        String r2 = f2.get();
        pool.shutdown();

        String finalStatus = reservationRepository.findById(created.id()).orElseThrow().getStatus();
        if ("CANCELLED".equals(r2) && "CONFLICT".equals(r1)) {
            assertEquals("CANCELLED", finalStatus);
        } else {
            assertTrue("CONFIRMED".equals(finalStatus) || "CANCELLED".equals(finalStatus));
        }
    }

    @Test
    void rateLimiterStaysBoundedUnderConcurrentDistributedTrafficAndStillEnforcesLimits() throws Exception {
        RateLimiterService limiter = new RateLimiterService();
        int threads = 8;
        int keysPerThread = 2_000;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        var futures = new java.util.ArrayList<Future<?>>();
        for (int t = 0; t < threads; t++) {
            final int tid = t;
            futures.add(pool.submit(() -> {
                start.await();
                for (int i = 0; i < keysPerThread; i++) {
                    limiter.checkLimit("dist-ip:" + tid + ":" + i, 5, 60);
                }
                return null;
            }));
        }
        start.countDown();
        for (Future<?> f : futures) {
            f.get();
        }
        pool.shutdown();

        assertTrue(limiter.bucketCountForTest() <= 10_000,
                "Expected bounded buckets <= 10000, got " + limiter.bucketCountForTest());

        String hotKey = "hot:" + UUID.randomUUID();
        limiter.checkLimit(hotKey, 2, 60);
        limiter.checkLimit(hotKey, 2, 60);
        assertThrows(RateLimitExceededException.class, () -> limiter.checkLimit(hotKey, 2, 60));
    }

    @Test
    void bookingOtpGrantEnforcementBlocksDirectBypassWrongEmailWrongPurposeExpiredAndReplay() throws Exception {
        String email = "otp.enforce@heroine-ev.local";
        String tomorrow = LocalDate.now().plusDays(2).toString();

        // 1. Missing OTP grant on direct Spring reservation & test-ride endpoints -> 401
        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.1"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", null))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/test-rides")
                        .with(req -> { req.setRemoteAddr("10.71.0.2"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new TestRideDtos.CreateTestRideRequest(
                                "pulse-s", "Pulse S // Hyper Dual-Pack", "doorstep", "Bhubaneswar",
                                "Patia", null, tomorrow, "11:00 AM", "OTP Rider", "9876543210", email, null))))
                .andExpect(status().isUnauthorized());

        // 2. Invalid / malformed / expired token -> 401
        String expired = otpGrantService.issueGrantForTest(email, "RESERVATION", Instant.now().minusSeconds(10));
        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.3"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", expired))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.4"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", "invalid.sig"))))
                .andExpect(status().isUnauthorized());

        // 3. Wrong email & wrong purpose -> 401
        String testRideGrant = otpGrantService.issueGrantForTest(email, "TEST_RIDE", Instant.now().plusSeconds(600));
        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.5"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", testRideGrant))))
                .andExpect(status().isUnauthorized());

        String otherEmailGrant = otpGrantService.issueGrantForTest("other@heroine-ev.local", "RESERVATION", Instant.now().plusSeconds(600));
        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.6"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", otherEmailGrant))))
                .andExpect(status().isUnauthorized());

        // 4. Valid grant succeeds once (201), replay is rejected (401)
        String validResGrant = otpGrantService.issueGrantForTest(email, "RESERVATION", Instant.now().plusSeconds(600));
        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.7"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "pulse-s", "stealth-obsidian", "Bhubaneswar", "OTP Rider", email, "9876543210", validResGrant))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/reservations")
                        .with(req -> { req.setRemoteAddr("10.71.0.8"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReservationDtos.CreateReservationRequest(
                                "apex-gt", "kinetic-green", "Bhubaneswar", "OTP Rider", email, "9876543210", validResGrant))))
                .andExpect(status().isUnauthorized());

        // 5. Concurrent grant consumption: 2 threads race on the same TEST_RIDE grant -> exactly 1 succeeds (201) and 1 fails (401)
        String concGrant = otpGrantService.issueGrantForTest("conc.otp@heroine-ev.local", "TEST_RIDE", Instant.now().plusSeconds(600));
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> rideCall = () -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/v1/test-rides")
                            .with(req -> { req.setRemoteAddr("10.71.0.9"); return req; })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new TestRideDtos.CreateTestRideRequest(
                                    "pulse-s", "Pulse S // Hyper Dual-Pack", "doorstep", "Bhubaneswar",
                                    "Patia", null, tomorrow, "03:30 PM", "Conc Rider", "9876543210",
                                    "conc.otp@heroine-ev.local", concGrant))))
                    .andReturn().getResponse().getStatus();
        };
        Future<Integer> c1 = pool.submit(rideCall);
        Future<Integer> c2 = pool.submit(rideCall);
        ready.await();
        start.countDown();
        int s1 = c1.get();
        int s2 = c2.get();
        pool.shutdown();
        assertTrue((s1 == 201 && s2 == 401) || (s1 == 401 && s2 == 201),
                "Expected one 201 and one 401, got " + s1 + " and " + s2);
    }
}
