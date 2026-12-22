package com.heroine.ev.reservation;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.identity.BookingOtpGrantService;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.vehicle.Vehicle;
import com.heroine.ev.vehicle.VehicleRepository;
import com.heroine.ev.vehicle.VehicleVariant;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class ReservationService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> ALLOWED_STATUSES = Set.of("HELD", "CONFIRMED", "CANCELLED", "EXPIRED");
    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.of(
            "HELD", Set.of("HELD", "CONFIRMED", "CANCELLED", "EXPIRED"),
            "CONFIRMED", Set.of("CONFIRMED", "CANCELLED"),
            "CANCELLED", Set.of("CANCELLED"),
            "EXPIRED", Set.of("EXPIRED")
    );

    private final ReservationRepository reservationRepository;
    private final VehicleRepository vehicleRepository;
    private final NotificationEventService notificationService;
    private final RateLimiterService rateLimiter;
    private final AuditService auditService;
    private final BookingOtpGrantService bookingOtpGrantService;

    public ReservationService(
            ReservationRepository reservationRepository,
            VehicleRepository vehicleRepository,
            NotificationEventService notificationService,
            RateLimiterService rateLimiter,
            AuditService auditService,
            BookingOtpGrantService bookingOtpGrantService
    ) {
        this.reservationRepository = reservationRepository;
        this.vehicleRepository = vehicleRepository;
        this.notificationService = notificationService;
        this.rateLimiter = rateLimiter;
        this.auditService = auditService;
        this.bookingOtpGrantService = bookingOtpGrantService;
    }

    @Transactional
    public ReservationDtos.ReservationView createReservation(
            ReservationDtos.CreateReservationRequest req,
            HeroinePrincipal principal,
            String clientIp
    ) {
        rateLimiter.checkLimit("reservation:" + clientIp, 10, 60);
        String normalizedEmail = req.email().trim().toLowerCase();
        bookingOtpGrantService.verifyAndConsume(
                req.verificationToken(),
                normalizedEmail,
                "RESERVATION",
                "RESERVATION_SUBMIT"
        );

        Vehicle vehicle = vehicleRepository.findBySlugAndActiveTrueForUpdate(req.vehicleSlug().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + req.vehicleSlug()));

        String rawColorway = req.colorwaySlug().trim();
        VehicleVariant matchedVariant = resolveActiveVariant(vehicle, rawColorway);
        String canonicalColorway = toColorwaySlug(matchedVariant.getColorwayName());

        if (reservationRepository.existsByEmailIgnoreCaseAndVehicleIdAndColorwaySlugAndStatusIn(
                normalizedEmail, vehicle.getId(), canonicalColorway, List.of("HELD", "CONFIRMED"))) {
            throw new ConflictException("An active reservation already exists for this vehicle and colorway");
        }

        String code = "RES-" + (100000 + RANDOM.nextInt(900000));

        Reservation r = new Reservation();
        r.setReservationCode(code);
        r.setUserId(principal != null ? principal.userId() : null);
        r.setVehicle(vehicle);
        r.setVariant(matchedVariant);
        r.setColorwaySlug(canonicalColorway);
        r.setCity(req.city().trim());
        r.setFullName(req.fullName().trim());
        r.setEmail(req.email().trim().toLowerCase());
        r.setPhone(req.phone().trim());
        r.setStatus("HELD");
        r.setHoldExpiresAt(Instant.now().plus(72, ChronoUnit.HOURS));
        r = reservationRepository.save(r);

        notificationService.queue(
                "RESERVATION_HELD",
                "EMAIL",
                r.getEmail(),
                "RESERVATION",
                r.getReservationCode(),
                "{\"reservationCode\":\"" + r.getReservationCode() + "\",\"vehicle\":\"" + vehicle.getSlug() + "\"}"
        );
        auditService.log(principal != null ? principal.userId() : null, "RESERVATION_CREATED",
                "RESERVATION", r.getReservationCode(), "Vehicle allocation held");

        return toView(r);
    }

    @Transactional(readOnly = true)
    public List<ReservationDtos.ReservationView> listForUser(UUID userId) {
        return reservationRepository.findAllByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(ReservationService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationDtos.ReservationView> listAll() {
        return reservationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ReservationService::toView)
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ReservationDtos.ReservationView> searchAdmin(String status, String q, int page, int size) {
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String normQ = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        return PageResponse.from(
                reservationRepository.searchAdmin(normStatus, normQ,
                                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")))
                        .map(ReservationService::toView)
        );
    }

    @Transactional
    public ReservationDtos.ReservationView updateStatus(UUID id, String rawStatus, UUID actorId) {
        String next = rawStatus.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(next)) {
            throw new BadRequestException("Unsupported reservation status: " + next);
        }
        Reservation r = reservationRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found"));
        String current = r.getStatus();
        if (!ALLOWED_TRANSITIONS.getOrDefault(current, Set.of()).contains(next)) {
            throw new ConflictException("Invalid reservation status transition from " + current + " to " + next);
        }
        r.setStatus(next);
        r = reservationRepository.save(r);
        notificationService.queue(
                "RESERVATION_STATUS_UPDATED",
                "EMAIL",
                r.getEmail(),
                "RESERVATION",
                r.getReservationCode(),
                "{\"reservationCode\":\"" + r.getReservationCode() + "\",\"status\":\"" + next + "\"}"
        );
        auditService.log(actorId, "RESERVATION_STATUS_UPDATED", "RESERVATION", r.getReservationCode(),
                "Status changed to " + next);
        return toView(r);
    }

    @Transactional
    public int expireOverdueHolds(UUID actorId) {
        Instant now = Instant.now();
        List<Reservation> overdue = reservationRepository.findAllByStatusAndHoldExpiresAtBeforeForUpdate("HELD", now);
        int count = 0;
        for (Reservation r : overdue) {
            if (!"HELD".equals(r.getStatus()) || r.getHoldExpiresAt() == null || !r.getHoldExpiresAt().isBefore(now)) {
                continue;
            }
            r.setStatus("EXPIRED");
            reservationRepository.save(r);
            notificationService.queueWithIdempotency(
                    "RESERVATION_EXPIRED",
                    "EMAIL",
                    r.getEmail(),
                    "RESERVATION",
                    r.getReservationCode(),
                    "{\"reservationCode\":\"" + r.getReservationCode() + "\"}",
                    "RES_EXPIRED:" + r.getReservationCode()
            );
            auditService.log(actorId, "RESERVATION_HOLD_EXPIRED", "RESERVATION", r.getReservationCode(),
                    "Overdue hold expired");
            count++;
        }
        return count;
    }

    private static VehicleVariant resolveActiveVariant(Vehicle vehicle, String rawColorway) {
        String normalizedInput = toColorwaySlug(rawColorway);
        return vehicle.getVariants().stream()
                .filter(VehicleVariant::isActive)
                .filter(v -> toColorwaySlug(v.getColorwayName()).equals(normalizedInput)
                        || v.getCode().equalsIgnoreCase(rawColorway.trim()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException(
                        "Unsupported or inactive colorway '" + rawColorway + "' for vehicle " + vehicle.getSlug()));
    }

    private static String toColorwaySlug(String name) {
        return name == null ? "" : name.trim().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
    }

    public static ReservationDtos.ReservationView toView(Reservation r) {
        return new ReservationDtos.ReservationView(
                r.getId(), r.getReservationCode(), r.getVehicle().getSlug(), r.getVehicle().getName(),
                r.getColorwaySlug(), r.getCity(), r.getFullName(), r.getStatus(),
                r.getHoldExpiresAt(), r.getCreatedAt()
        );
    }
}
