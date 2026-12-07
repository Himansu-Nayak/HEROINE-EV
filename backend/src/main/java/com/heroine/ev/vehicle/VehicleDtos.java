package com.heroine.ev.vehicle;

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
}
