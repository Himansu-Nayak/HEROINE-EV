package com.heroine.ev.reservation;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ReservationDtos {

    private ReservationDtos() {}

    public record CreateReservationRequest(
            @NotBlank String vehicleSlug,
            @NotBlank @Size(max = 64) String colorwaySlug,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 10, max = 32) String phone,
            String verificationToken
    ) {
        public CreateReservationRequest(
                String vehicleSlug,
                String colorwaySlug,
                String city,
                String fullName,
                String email,
                String phone
        ) {
            this(vehicleSlug, colorwaySlug, city, fullName, email, phone, null);
        }
    }

    public record ReservationView(
            UUID id,
            String reservationCode,
            String vehicleSlug,
            String vehicleName,
            String colorwaySlug,
            String city,
            String fullName,
            String status,
            Instant holdExpiresAt,
            Instant createdAt
    ) {}

    public record UpdateReservationStatusRequest(@NotBlank String status) {}
}
