package com.heroine.ev.inventory;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class InventoryDtos {

    private InventoryDtos() {}

    public record InventoryView(
            UUID id,
            UUID dealerId,
            String dealerName,
            String dealerCity,
            UUID vehicleId,
            String vehicleSlug,
            String vehicleName,
            String colorwaySlug,
            int availableQty,
            int reservedQty,
            String status,
            long version,
            Instant updatedAt
    ) {}

    public record InventoryMovementView(
            UUID id,
            UUID inventoryId,
            int deltaAvailable,
            int deltaReserved,
            String reason,
            UUID actorUserId,
            Instant createdAt
    ) {}

    public record CreateInventoryRequest(
            @NotNull UUID dealerId,
            @NotNull UUID vehicleId,
            @NotBlank @Size(max = 64) String colorwaySlug,
            @Min(0) int availableQty,
            @Size(max = 300) String reason
    ) {}

    public record AdjustInventoryRequest(
            int deltaAvailable,
            @NotBlank @Size(min = 3, max = 300) String reason
    ) {}

    public record UpdateInventoryStatusRequest(
            @NotBlank @Size(max = 32) String status
    ) {}
}
