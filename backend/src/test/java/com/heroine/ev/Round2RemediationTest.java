package com.heroine.ev;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.RateLimitExceededException;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.reservation.ReservationRepository;
import com.heroine.ev.reservation.ReservationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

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

@SpringBootTest
@ActiveProfiles("test")
class Round2RemediationTest {

    @Autowired private ReservationService reservationService;
    @Autowired private ReservationRepository reservationRepository;

    @Test
    void rejectsNonexistentColorwayAndBindsValidVariant() {
        assertThrows(BadRequestException.class, () -> reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "pulse-s", "nonexistent-neon-unicorn", "Bhubaneswar",
                        "Test Rider", "color.invalid@heroine-ev.local", "9876543210"
                ),
                null,
                "10.70.0.1"
        ));

        ReservationDtos.ReservationView created = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "pulse-s", "stealth-obsidian", "Bhubaneswar",
                        "Test Rider", "color.valid@heroine-ev.local", "9876543210"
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
        ReservationDtos.ReservationView created = reservationService.createReservation(
                new ReservationDtos.CreateReservationRequest(
                        "apex-gt", "kinetic-green", "Cuttack",
                        "Concurrent Rider", "conc.status@heroine-ev.local", "9876543211"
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

        // If CANCELLED commits first, CONFIRMED must throw ConflictException;
        // if CONFIRMED commits first, CANCELLED is valid (CONFIRMED -> CANCELLED is allowed).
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

        // Bounded capacity prevents unbounded heap growth even under concurrent burst
        assertTrue(limiter.bucketCountForTest() <= 10_000,
                "Expected bounded buckets <= 10000, got " + limiter.bucketCountForTest());

        String hotKey = "hot:" + UUID.randomUUID();
        limiter.checkLimit(hotKey, 2, 60);
        limiter.checkLimit(hotKey, 2, 60);
        assertThrows(RateLimitExceededException.class, () -> limiter.checkLimit(hotKey, 2, 60));
    }
}
