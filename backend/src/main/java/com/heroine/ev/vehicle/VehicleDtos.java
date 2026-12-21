package com.heroine.ev.vehicle;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class VehicleDtos {

    private VehicleDtos() {}

    public record VariantSummary(
            UUID id,
            String code,
            String name,
            String colorwayName,
            String colorwayHex,
            int priceDeltaInr
    ) {}

    public record SpecificationItem(
            String specGroup,
            String specKey,
            String specValue
    ) {}

    public record VehicleSummary(
            UUID id,
            String slug,
            String name,
            String category,
            String tagline,
            int basePriceInr,
            int rangeKm,
            int topSpeedKmh,
            String sprint040
    ) {}

    public record VehicleDetail(
            UUID id,
            String slug,
            String name,
            String category,
            String tagline,
            int basePriceInr,
            int rangeKm,
            int topSpeedKmh,
            String sprint040,
            List<VariantSummary> variants,
            List<SpecificationItem> specifications
    ) {}

    public record AdminVehicleView(
            UUID id,
            String slug,
            String name,
            String category,
            String tagline,
            int basePriceInr,
            int rangeKm,
            int topSpeedKmh,
            String sprint040,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record CreateVehicleRequest(
            @NotBlank @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "Slug must be lowercase letters, digits, and hyphens") @Size(max = 64) String slug,
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 64) String category,
            @NotBlank @Size(max = 255) String tagline,
            @Min(1) int basePriceInr,
            @Min(1) int rangeKm,
            @Min(1) int topSpeedKmh,
            @NotBlank @Size(max = 16) String sprint040
    ) {}

    public record UpdateVehicleRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 64) String category,
            @NotBlank @Size(max = 255) String tagline,
            @Min(1) int basePriceInr,
            @Min(1) int rangeKm,
            @Min(1) int topSpeedKmh,
            @NotBlank @Size(max = 16) String sprint040
    ) {}

    public record UpdateVehicleStatusRequest(boolean active) {}
}
