package com.heroine.ev.testride;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class TestRideDtos {

    private TestRideDtos() {}

    public record CreateTestRideRequest(
            @NotBlank String vehicleSlug,
            @NotBlank @Size(max = 120) String variantName,
            @NotBlank @Pattern(regexp = "studio|doorstep", message = "Must be studio or doorstep") String experienceMode,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(max = 200) String locationName,
            String dealerSlug,
            @NotBlank @Size(max = 32) String slotDate,
            @NotBlank @Size(max = 32) String slotTime,
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Size(min = 10, max = 32) String phone,
            @NotBlank @Email @Size(max = 255) String email,
            String verificationToken
    ) {
        public CreateTestRideRequest(
                String vehicleSlug,
                String variantName,
                String experienceMode,
                String city,
                String locationName,
                String dealerSlug,
                String slotDate,
                String slotTime,
                String fullName,
                String phone,
                String email
        ) {
            this(vehicleSlug, variantName, experienceMode, city, locationName, dealerSlug, slotDate, slotTime, fullName, phone, email, null);
        }
    }

    public record TestRideView(
            UUID id,
            String passCode,
            String vehicleSlug,
            String vehicleName,
            String variantName,
            String experienceMode,
            String city,
            String locationName,
            String slotDate,
            String slotTime,
            String fullName,
            String status,
            Instant createdAt
    ) {}

    public record UpdateTestRideStatusRequest(@NotBlank String status) {}

    public record RescheduleTestRideRequest(
            @NotBlank @Size(max = 32) String slotDate,
            @NotBlank @Size(max = 32) String slotTime
    ) {}
}
