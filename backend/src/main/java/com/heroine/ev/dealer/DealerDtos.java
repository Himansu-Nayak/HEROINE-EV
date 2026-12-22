package com.heroine.ev.dealer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class DealerDtos {

    private DealerDtos() {}

    public record DealerView(
            UUID id,
            String slug,
            String name,
            String city,
            String address,
            String phone,
            String operatingHours,
            boolean flagship,
            boolean active
    ) {}

    public record CreateDealerRequest(
            @NotBlank @Size(max = 80) String slug,
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(max = 255) String address,
            @Size(max = 32) String phone,
            @NotBlank @Size(max = 120) String operatingHours,
            boolean flagship
    ) {}

    public record UpdateDealerRequest(
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(max = 255) String address,
            @Size(max = 32) String phone,
            @NotBlank @Size(max = 120) String operatingHours,
            boolean flagship,
            boolean active
    ) {}

    public record UpdateDealerStatusRequest(boolean active) {}
}
