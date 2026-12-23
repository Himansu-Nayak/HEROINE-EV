package com.heroine.ev.erp;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class ProcurementGrnDtos {

    private ProcurementGrnDtos() {}

    public record PurchaseOrderLineView(
            UUID id,
            UUID poId,
            UUID skuId,
            String skuCode,
            String skuName,
            boolean serialTracked,
            int orderedQty,
            int receivedQty,
            int acceptedQty,
            int qcHoldQty,
            int rejectedQty,
            int invoicedQty,
            int outstandingQty,
            int replacementDueQty,
            long unitCostPaise,
            int taxRateBps
    ) {}

    public record SerializedUnitReceiptInput(
            @NotBlank @Size(max = 64) String vin,
            @NotBlank @Size(max = 80) String motorSerial,
            @NotBlank @Size(max = 80) String batterySerial,
            @Size(max = 80) String chargerSerial,
            @Size(max = 120) String vehicleModel,
            @Size(max = 120) String variantName,
            @Size(max = 80) String colorway,
            @Size(max = 160) String locationLabel
    ) {}

    public record GrnLineInput(
            @NotNull UUID poLineId,
            @Min(1) int receivedQty,
            @Valid List<SerializedUnitReceiptInput> serializedUnits
    ) {}

    public record CreateGrnRequest(
            @NotBlank @Size(max = 80) String challanNumber,
            @Size(max = 80) String shipmentRef,
            @Size(max = 32) String warehouseCode,
            @NotBlank @Size(max = 120) String idempotencyKey,
            @Size(max = 400) String notes,
            @NotEmpty @Valid List<GrnLineInput> lines
    ) {}

    public record GrnLineView(
            UUID id,
            UUID grnId,
            UUID poLineId,
            UUID skuId,
            String skuCode,
            String skuName,
            boolean serialTracked,
            int receivedQty,
            int acceptedQty,
            int qcHoldQty,
            int explicitHoldQty,
            int rejectedQty,
            int invoicedQty,
            int eligibleToInvoiceQty,
            long unitCostPaise,
            int taxRateBps
    ) {}

    public record GrnQcInspectionView(
            UUID id,
            UUID grnId,
            UUID grnLineId,
            UUID vehicleUnitId,
            String vin,
            UUID skuId,
            String skuCode,
            String decision,
            String defectCode,
            String remarks,
            String checklistJson,
            UUID inspectedBy,
            Instant inspectedAt,
            UUID releasedBy,
            Instant releasedAt
    ) {}

    public record GrnView(
            UUID id,
            String grnNumber,
            UUID poId,
            String poNumber,
            UUID supplierId,
            String supplierName,
            UUID warehouseId,
            String warehouseCode,
            String challanNumber,
            String shipmentRef,
            String status,
            String notes,
            UUID receivedBy,
            Instant receivedAt,
            List<GrnLineView> lines,
            List<GrnQcInspectionView> inspections
    ) {}

    public record SubmitQcInspectionRequest(
            @NotNull UUID inspectionId,
            @NotBlank String decision,
            @Size(max = 64) String defectCode,
            @NotBlank @Size(max = 400) String remarks,
            String checklistJson,
            @Min(0) Integer passQty,
            @Min(0) Integer holdQty,
            @Min(0) Integer failQty
    ) {
        public SubmitQcInspectionRequest(UUID inspectionId, String decision, String defectCode, String remarks, String checklistJson) {
            this(inspectionId, decision, defectCode, remarks, checklistJson, null, null, null);
        }
    }

    public record GrnAllocationInput(
            @NotNull UUID grnLineId,
            @Min(1) int allocatedQty
    ) {}

    public record SupplierInvoiceLineInput(
            @NotNull UUID poLineId,
            UUID grnLineId,
            @Min(1) int invoicedQty,
            @Min(0) long unitCostPaise,
            @Min(0) int taxRateBps,
            @Valid List<GrnAllocationInput> grnAllocations
    ) {
        public SupplierInvoiceLineInput(UUID poLineId, UUID grnLineId, int invoicedQty, long unitCostPaise, int taxRateBps) {
            this(poLineId, grnLineId, invoicedQty, unitCostPaise, taxRateBps, null);
        }
    }

    public record RegisterSupplierInvoiceRequest(
            @NotNull UUID poId,
            @NotBlank @Size(max = 80) String invoiceNumber,
            @NotNull LocalDate invoiceDate,
            @Min(0) long freightPaise,
            @Min(0) long discountPaise,
            @NotBlank @Size(max = 120) String idempotencyKey,
            @NotEmpty @Valid List<SupplierInvoiceLineInput> lines
    ) {}

    public record SupplierInvoiceLineView(
            UUID id,
            UUID poLineId,
            UUID grnLineId,
            UUID skuId,
            String skuCode,
            int invoicedQty,
            long unitCostPaise,
            int taxRateBps,
            long lineTotalPaise
    ) {}

    public record SupplierInvoiceView(
            UUID id,
            UUID supplierId,
            String supplierName,
            UUID poId,
            String poNumber,
            String invoiceNumber,
            LocalDate invoiceDate,
            long subtotalPaise,
            long taxPaise,
            long freightPaise,
            long discountPaise,
            long totalPaise,
            String matchStatus,
            String varianceNotes,
            UUID journalEntryId,
            Instant createdAt,
            List<SupplierInvoiceLineView> lines
    ) {}

    public record PurchaseOrderDetailView(
            ErpDtos.PurchaseOrderView order,
            List<PurchaseOrderLineView> lines,
            List<GrnView> grns,
            List<SupplierInvoiceView> invoices
    ) {}

    public record ProcurementReconciliationView(
            long purchaseOrderCount,
            long grnCount,
            long pendingQcCount,
            long totalOrderedQty,
            long totalReceivedQty,
            long totalAcceptedQty,
            long totalQcHoldQty,
            long totalRejectedQty,
            long totalLegacyReceivedQty,
            long totalInvoicedQty,
            long inventoryAssetDebitPaise,
            long grniCreditPaise,
            long grniDebitPaise,
            long grniNetBalancePaise,
            long apPostedCreditPaise,
            boolean balanced,
            List<String> discrepancies
    ) {}
}
