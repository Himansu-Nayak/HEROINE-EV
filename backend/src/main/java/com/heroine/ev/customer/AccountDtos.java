package com.heroine.ev.customer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class AccountDtos {

    private AccountDtos() {}

    public record ProfileView(
            UUID userId,
            UUID customerId,
            String firstName,
            String lastName,
            String fullName,
            String email,
            String phone,
            String preferredCity,
            String status,
            boolean emailVerified
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 1, max = 80) String firstName,
            @NotBlank @Size(min = 1, max = 80) String lastName,
            @Size(max = 32) String phone,
            @Size(max = 80) String preferredCity
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 72) String newPassword
    ) {}
}
