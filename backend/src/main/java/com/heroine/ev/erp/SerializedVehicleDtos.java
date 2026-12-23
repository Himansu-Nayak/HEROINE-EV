package com.heroine.ev.erp;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SerializedVehicleDtos {

    private SerializedVehicleDtos() {}

    public record VehicleUnitView(
            UUID id,
            String assetCode,
            String vin,
            UUID skuId,
            String skuCode,
            String vehicleModel,
            String variantName,
            String colorway,
            String motorSerial,
            String batterySerial,
            String chargerSerial,
            UUID warehouseId,
            String warehouseCode,
            String warehouseName,
            String locationLabel,
            String custodianType,
            UUID custodianId,
            String custodianName,
            String ownershipType,
            String ownerPartyName,
            String qualityStatus,
            String inventoryStatus,
            String acquisitionRef,
            long version,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ComponentHistoryView(
            UUID id,
            UUID vehicleUnitId,
            String componentType,
            String serialNumber,
            boolean active,
            Instant assignedAt,
            Instant removedAt,
            String reason,
            UUID actorUserId
    ) {}

    public record VehicleHistoryView(
            UUID id,
            UUID vehicleUnitId,
            String eventType,
            UUID fromWarehouseId,
            UUID toWarehouseId,
            String fromStatus,
            String toStatus,
            String fromQualityStatus,
            String toQualityStatus,
            String fromCustodian,
            String toCustodian,
            String referenceCode,
            String notes,
            UUID actorUserId,
            Instant createdAt
    ) {}

    public record VehicleUnitDetailView(
            VehicleUnitView unit,
            List<ComponentHistoryView> components,
            List<VehicleHistoryView> history
    ) {}

    public record RegisterVehicleUnitRequest(
            @Size(max = 48) String assetCode,
            @NotBlank @Size(max = 64) String vin,
            @NotBlank @Size(max = 64) String skuCode,
            @NotBlank @Size(max = 120) String vehicleModel,
            @NotBlank @Size(max = 120) String variantName,
            @NotBlank @Size(max = 80) String colorway,
            @NotBlank @Size(max = 80) String motorSerial,
            @NotBlank @Size(max = 80) String batterySerial,
            @Size(max = 80) String chargerSerial,
            @NotBlank @Size(max = 32) String warehouseCode,
            @Size(max = 160) String locationLabel,
            @Size(max = 32) String custodianType,
            @Size(max = 160) String custodianName,
            @Size(max = 32) String ownershipType,
            @Size(max = 160) String ownerPartyName,
            @Size(max = 24) String qualityStatus,
            @Size(max = 24) String inventoryStatus,
            @Size(max = 120) String acquisitionRef
    ) {}

    public record AssignWarehouseRequest(
            @NotBlank @Size(max = 32) String warehouseCode,
            @Size(max = 160) String locationLabel,
            @NotBlank @Size(max = 400) String notes
    ) {}

    public record TransferVehicleRequest(
            @NotBlank @Size(max = 32) String targetWarehouseCode,
            @Size(max = 160) String locationLabel,
            @Size(max = 32) String custodianType,
            @Size(max = 160) String custodianName,
            @Size(max = 120) String referenceCode,
            @NotBlank @Size(max = 400) String notes
    ) {}

    public record QualityActionRequest(
            @NotBlank String action,
            @NotBlank @Size(max = 400) String reason,
            String targetInventoryStatus
    ) {}

    public record TransitionStatusRequest(
            @NotBlank String targetStatus,
            @NotBlank @Size(max = 400) String notes,
            String referenceCode,
            String custodianType,
            String custodianName,
            String ownershipType,
            String ownerPartyName
    ) {
        public TransitionStatusRequest(
                String targetStatus, String notes, String custodianType,
                String custodianName, String ownershipType, String ownerPartyName
        ) {
            this(targetStatus, notes, null, custodianType, custodianName, ownershipType, ownerPartyName);
        }
    }

    public record SwapComponentRequest(
            @NotBlank String componentType,
            @NotBlank @Size(max = 80) String newSerialNumber,
            @NotBlank @Size(max = 240) String reason
    ) {}

    public record VehicleOverviewSummary(
            long totalUnits,
            long availableUnits,
            long qcHoldUnits,
            long inTransitUnits,
            long soldOrDeliveredUnits
    ) {}

    public record VehicleReconciliationRow(
            String warehouseCode,
            String skuCode,
            int balanceOnHandQty,
            long serializedOnHandCount,
            int balanceQcHoldQty,
            long serializedQcHoldCount,
            int balanceReservedQty,
            long serializedReservedCount,
            int balanceDamagedQty,
            long serializedDamagedCount,
            int balanceDemoQty,
            long serializedDemoCount,
            boolean matched
    ) {}

    public record VehicleReconciliationReport(
            boolean balanced,
            VehicleOverviewSummary summary,
            List<VehicleReconciliationRow> rows,
            List<ErpDtos.ReconciliationCheck> checks,
            List<String> discrepancies
    ) {}
}
