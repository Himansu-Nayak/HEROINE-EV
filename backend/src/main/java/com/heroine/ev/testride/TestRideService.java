package com.heroine.ev.testride;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.dealer.Dealer;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.vehicle.Vehicle;
import com.heroine.ev.vehicle.VehicleRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class TestRideService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> ALLOWED_STATUSES = Set.of("SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW");
    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.of(
            "SCHEDULED", Set.of("SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"),
            "COMPLETED", Set.of("COMPLETED"),
            "CANCELLED", Set.of("CANCELLED"),
            "NO_SHOW", Set.of("NO_SHOW")
    );

    private final TestRideRepository testRideRepository;
    private final VehicleRepository vehicleRepository;
    private final DealerRepository dealerRepository;
    private final NotificationEventService notificationService;
    private final RateLimiterService rateLimiter;
    private final AuditService auditService;
    private final BookingOtpGrantService bookingOtpGrantService;

    public TestRideService(
            TestRideRepository testRideRepository,
            VehicleRepository vehicleRepository,
            DealerRepository dealerRepository,
            NotificationEventService notificationService,
            RateLimiterService rateLimiter,
            AuditService auditService,
            BookingOtpGrantService bookingOtpGrantService
    ) {
        this.testRideRepository = testRideRepository;
        this.vehicleRepository = vehicleRepository;
        this.dealerRepository = dealerRepository;
        this.notificationService = notificationService;
        this.rateLimiter = rateLimiter;
        this.auditService = auditService;
        this.bookingOtpGrantService = bookingOtpGrantService;
    }

    @Transactional
    public TestRideDtos.TestRideView createBooking(
            TestRideDtos.CreateTestRideRequest req,
            HeroinePrincipal principal,
            String clientIp
    ) {
        rateLimiter.checkLimit("testride:" + clientIp, 10, 60);
        String normalizedEmail = req.email().trim().toLowerCase();
        bookingOtpGrantService.verifyAndConsume(
                req.verificationToken(),
                normalizedEmail,
                "TEST_RIDE",
                "TEST_RIDE_SUBMIT"
        );

        LocalDate parsedDate;
        try {
            parsedDate = LocalDate.parse(req.slotDate().trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid slotDate format; expected YYYY-MM-DD");
        }
        if (parsedDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Test ride slotDate cannot be in the past");
        }

        Vehicle vehicle = vehicleRepository.findBySlugAndActiveTrueForUpdate(req.vehicleSlug().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + req.vehicleSlug()));

        if (testRideRepository.existsByEmailIgnoreCaseAndVehicleIdAndSlotDateAndSlotTimeAndStatus(
                normalizedEmail, vehicle.getId(), req.slotDate().trim(), req.slotTime().trim(), "SCHEDULED")) {
            throw new ConflictException("An active test ride booking already exists for this vehicle, date, and time preference");
        }

        Dealer dealer = null;
        if (req.dealerSlug() != null && !req.dealerSlug().isBlank()) {
            dealer = dealerRepository.findBySlugAndActiveTrue(req.dealerSlug().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Dealer not found: " + req.dealerSlug()));
        }

        String prefix = vehicle.getSlug().replaceAll("[^a-zA-Z]", "").toUpperCase();
        prefix = prefix.length() >= 3 ? prefix.substring(0, 3) : "EV";
        byte[] bytes = new byte[5];
        RANDOM.nextBytes(bytes);
        String entropy = java.util.HexFormat.of().withUpperCase().formatHex(bytes);
        String passCode = "HRN-" + entropy + "-" + prefix;

        TestRideBooking b = new TestRideBooking();
        b.setPassCode(passCode);
        b.setUserId(principal != null ? principal.userId() : null);
        b.setVehicle(vehicle);
        b.setDealer(dealer);
        b.setVariantName(req.variantName().trim());
        b.setExperienceMode(req.experienceMode().trim());
        b.setCity(req.city().trim());
        b.setLocationName(req.locationName().trim());
        b.setSlotDate(req.slotDate().trim());
        b.setSlotTime(req.slotTime().trim());
        b.setFullName(req.fullName().trim());
        b.setPhone(req.phone().trim());
        b.setEmail(req.email().trim().toLowerCase());
        b.setStatus("SCHEDULED");
        b = testRideRepository.save(b);

        notificationService.queue(
                "TEST_RIDE_BOOKED",
                "EMAIL",
                b.getEmail(),
                "TEST_RIDE",
                b.getPassCode(),
                "{\"passCode\":\"" + b.getPassCode() + "\",\"vehicle\":\"" + vehicle.getSlug() + "\"}"
        );
        auditService.log(principal != null ? principal.userId() : null, "TEST_RIDE_BOOKED",
                "TEST_RIDE", b.getPassCode(), "Test ride scheduled");

        return toView(b);
    }

    @Transactional(readOnly = true)
    public TestRideDtos.TestRideView getByPassCode(String passCode, String clientIp) {
        rateLimiter.checkLimit("pass-lookup:" + clientIp, 20, 60);
        TestRideBooking b = testRideRepository.findByPassCodeIgnoreCase(passCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Test ride pass not found"));
        return toView(b);
    }

    @Transactional(readOnly = true)
    public TestRideDtos.TestRideView getByPassCode(String passCode) {
        return getByPassCode(passCode, "internal");
    }

    @Transactional(readOnly = true)
    public List<TestRideDtos.TestRideView> listForUser(UUID userId) {
        return testRideRepository.findAllByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(TestRideService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TestRideDtos.TestRideView> listAll() {
        return testRideRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(TestRideService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<TestRideDtos.TestRideView> searchAdmin(String status, String q, int page, int size) {
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String normQ = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        return PageResponse.from(
                testRideRepository.searchAdmin(normStatus, normQ,
                                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")))
                        .map(TestRideService::toView)
        );
    }

    @Transactional
    public TestRideDtos.TestRideView updateStatus(UUID id, String rawStatus, UUID actorId) {
        String next = rawStatus.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(next)) {
            throw new BadRequestException("Unsupported test ride status: " + next);
        }
        TestRideBooking b = testRideRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Test ride booking not found"));
        String current = b.getStatus();
        if (!ALLOWED_TRANSITIONS.getOrDefault(current, Set.of()).contains(next)) {
            throw new ConflictException("Invalid test ride status transition from " + current + " to " + next);
        }
        b.setStatus(next);
        b = testRideRepository.save(b);
        notificationService.queue(
                "TEST_RIDE_STATUS_UPDATED",
                "EMAIL",
                b.getEmail(),
                "TEST_RIDE",
                b.getPassCode(),
                "{\"passCode\":\"" + b.getPassCode() + "\",\"status\":\"" + next + "\"}"
        );
        auditService.log(actorId, "TEST_RIDE_STATUS_UPDATED", "TEST_RIDE", b.getPassCode(),
                "Status changed to " + next);
        return toView(b);
    }

    @Transactional
    public TestRideDtos.TestRideView cancelForUser(String passCode, UUID userId) {
        TestRideBooking b = testRideRepository.findByPassCodeIgnoreCase(passCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Test ride booking not found"));
        if (b.getUserId() == null || !b.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Test ride booking not found");
        }
        if (!"SCHEDULED".equals(b.getStatus())) {
            throw new ConflictException("Only SCHEDULED test ride bookings can be cancelled");
        }
        b.setStatus("CANCELLED");
        b = testRideRepository.save(b);
        notificationService.queue(
                "TEST_RIDE_CANCELLED",
                "EMAIL",
                b.getEmail(),
                "TEST_RIDE",
                b.getPassCode(),
                "{\"passCode\":\"" + b.getPassCode() + "\",\"status\":\"CANCELLED\"}"
        );
        auditService.log(userId, "TEST_RIDE_CANCELLED_BY_CUSTOMER", "TEST_RIDE", b.getPassCode(),
                "Customer cancelled test ride booking");
        return toView(b);
    }

    @Transactional
    public TestRideDtos.TestRideView rescheduleForUser(
            String passCode,
            UUID userId,
            TestRideDtos.RescheduleTestRideRequest req
    ) {
        TestRideBooking b = testRideRepository.findByPassCodeIgnoreCase(passCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Test ride booking not found"));
        if (b.getUserId() == null || !b.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Test ride booking not found");
        }
        if (!"SCHEDULED".equals(b.getStatus())) {
            throw new ConflictException("Only SCHEDULED test ride bookings can be rescheduled");
        }

        String nextDate = req.slotDate().trim();
        String nextTime = req.slotTime().trim();
        LocalDate parsedDate;
        try {
            parsedDate = LocalDate.parse(nextDate);
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid slotDate format; expected YYYY-MM-DD");
        }
        if (parsedDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Test ride slotDate cannot be in the past");
        }

        boolean sameSlot = nextDate.equals(b.getSlotDate()) && nextTime.equalsIgnoreCase(b.getSlotTime());
        if (!sameSlot && testRideRepository.existsByEmailIgnoreCaseAndVehicleIdAndSlotDateAndSlotTimeAndStatus(
                b.getEmail(), b.getVehicle().getId(), nextDate, nextTime, "SCHEDULED")) {
            throw new ConflictException("An active test ride booking already exists for this vehicle, date, and time preference");
        }

        b.setSlotDate(nextDate);
        b.setSlotTime(nextTime);
        b = testRideRepository.save(b);
        notificationService.queue(
                "TEST_RIDE_RESCHEDULED",
                "EMAIL",
                b.getEmail(),
                "TEST_RIDE",
                b.getPassCode(),
                "{\"passCode\":\"" + b.getPassCode() + "\",\"slotDate\":\"" + nextDate + "\",\"slotTime\":\"" + nextTime + "\"}"
        );
        auditService.log(userId, "TEST_RIDE_RESCHEDULED_BY_CUSTOMER", "TEST_RIDE", b.getPassCode(),
                "Rescheduled to " + nextDate + " " + nextTime);
        return toView(b);
    }

    public static TestRideDtos.TestRideView toView(TestRideBooking b) {
        return new TestRideDtos.TestRideView(
                b.getId(), b.getPassCode(), b.getVehicle().getSlug(), b.getVehicle().getName(),
                b.getVariantName(), b.getExperienceMode(), b.getCity(), b.getLocationName(),
                b.getSlotDate(), b.getSlotTime(), b.getFullName(), b.getStatus(), b.getCreatedAt()
        );
    }
}
