package com.heroine.ev.erp;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class ErpDtos {

    private ErpDtos() {}

    public record AccountView(UUID id, String code, String name, String accountType, String subType, String normalBalance, boolean isSystem, boolean active) {}

    public record CreateAccountRequest(
            @NotBlank @Size(max = 24) String code,
            @NotBlank @Size(max = 160) String name,
            @NotBlank String accountType,
            @NotBlank String subType,
            @NotBlank String normalBalance
    ) {}

    public record JournalLineInput(
            @NotBlank String accountCode,
            @Min(0) long debitPaise,
            @Min(0) long creditPaise,
            String costCentreCode,
            String description
    ) {}

    public record CreateJournalRequest(
            @NotNull LocalDate postingDate,
            @NotBlank String sourceType,
            String sourceId,
            String reference,
            @NotBlank @Size(max = 400) String description,
            @NotEmpty @Valid List<JournalLineInput> lines
    ) {}

    public record JournalLineView(UUID id, String accountCode, String accountName, String accountType, long debitPaise, long creditPaise, String costCentreCode, String description) {}

    public record JournalEntryView(UUID id, String journalNumber, LocalDate postingDate, String periodCode, String sourceType, String reference, String description, String status, UUID reversedJournalId, List<JournalLineView> lines) {}

    public record TrialBalanceRow(String accountCode, String accountName, String accountType, long totalDebitPaise, long totalCreditPaise, long netBalancePaise) {}

    public record TrialBalanceReport(long totalDebitsPaise, long totalCreditsPaise, boolean balanced, List<TrialBalanceRow> rows) {}

    public record ProfitLossReport(LocalDate fromDate, LocalDate toDate, long totalRevenuePaise, long cogsPaise, long grossProfitPaise, long operatingExpensesPaise, long netProfitPaise, List<TrialBalanceRow> incomeRows, List<TrialBalanceRow> expenseRows) {}

    public record BalanceSheetReport(long totalAssetsPaise, long totalLiabilitiesPaise, long totalEquityPaise, long currentPeriodNetProfitPaise, boolean balanced, List<TrialBalanceRow> assetRows, List<TrialBalanceRow> liabilityRows, List<TrialBalanceRow> equityRows) {}

    public record CashFlowReport(long operatingCashFlowPaise, long investingCashFlowPaise, long financingCashFlowPaise, long netCashChangePaise, long closingCashAndBankPaise) {}

    public record ReconciliationCheck(String checkName, boolean passed, String details) {}

    public record AccountingReconciliationReport(boolean allPassed, List<ReconciliationCheck> checks) {}

    public record CostCentreView(UUID id, String code, String name, String description) {}

    public record CreateInceptionExpenseRequest(
            @NotNull LocalDate expenseDate,
            @NotBlank @Size(max = 160) String vendorName,
            @NotBlank @Size(max = 400) String description,
            @NotBlank @Size(max = 64) String category,
            @NotBlank String costCentreCode,
            @Positive long amountPaise,
            @NotBlank @Size(max = 80) String paymentSource,
            @NotBlank @Size(max = 120) String invoiceRef,
            String verificationStatus,
            boolean postToLedger,
            String expenseAccountCode
    ) {}

    public record InceptionExpenseView(UUID id, String entryNumber, LocalDate expenseDate, String vendorName, String description, String category, String costCentreCode, long amountPaise, String paymentSource, String invoiceRef, String verificationStatus, UUID journalEntryId) {}

    public record CreateCapitalRequest(
            @NotNull LocalDate entryDate,
            @NotBlank String capitalType,
            @NotBlank @Size(max = 160) String sourceName,
            @Positive long amountPaise,
            String notes,
            boolean postToLedger
    ) {}

    public record CapitalEntryView(UUID id, String entryNumber, LocalDate entryDate, String capitalType, String sourceName, long amountPaise, String notes, UUID journalEntryId) {}

    public record CreateBudgetRequest(
            @NotBlank @Size(max = 160) String budgetName,
            @NotBlank String periodCode,
            @NotBlank String costCentreCode,
            @NotBlank String accountCode,
            @NotBlank String scenario,
            @Min(0) long budgetPaise,
            String notes
    ) {}

    public record BudgetRowView(UUID id, String budgetName, String periodCode, String costCentreCode, String accountCode, String accountName, String scenario, long budgetPaise, long actualPaise, long variancePaise, boolean isForecastEstimate, String notes) {}

    public record InceptionSummaryView(long totalRecordedExpenditurePaise, long verifiedExpenditurePaise, long ownerConfirmedPaise, long awaitingReconciliationPaise, long totalCapitalInjectedPaise, long totalLoansPaise, long accountingNetProfitPaise, long closingCashAndBankPaise) {}

    public record WarehouseView(UUID id, String code, String name, String city, String state, String warehouseType, boolean active) {}

    public record CreateWarehouseRequest(@NotBlank String code, @NotBlank String name, @NotBlank String city, @NotBlank String state, @NotBlank String warehouseType) {}

    public record SkuView(UUID id, String skuCode, String name, String category, long unitCostPaise, long sellingPricePaise, int taxRateBps, int reorderThreshold, boolean serialTracked) {}

    public record CreateSkuRequest(@NotBlank String skuCode, @NotBlank String name, @NotBlank String category, @Min(0) long unitCostPaise, @Min(0) long sellingPricePaise, @Min(0) int taxRateBps, @Min(0) int reorderThreshold, boolean serialTracked) {}

    public record StockBalanceView(UUID warehouseId, String warehouseCode, String warehouseName, UUID skuId, String skuCode, String skuName, String category, int onHandQty, int reservedQty, int damagedQty, int availableQty, long valuationPaise, boolean lowStock) {}

    public record StockMovementRequest(@NotBlank String warehouseCode, @NotBlank String skuCode, @NotBlank String movementType, @NotNull Integer deltaOnHand, Integer deltaReserved, Integer deltaDamaged, @NotBlank String reason, String referenceType, String referenceId) {}

    public record StockTransferRequest(@NotBlank String fromWarehouseCode, @NotBlank String toWarehouseCode, @NotBlank String skuCode, @Positive int quantity, @NotBlank String reason) {}

    public record InventoryReconciliationReport(boolean balanced, List<ReconciliationCheck> checks) {}

    public record SupplierView(UUID id, String code, String name, String contactName, String email, String phone, String gstin, int paymentTermsDays, String status) {}

    public record CreateSupplierRequest(@NotBlank String code, @NotBlank String name, String contactName, String email, String phone, String gstin, @Min(0) int paymentTermsDays) {}

    public record PurchaseOrderItemInput(@NotBlank String skuCode, @Positive int quantity, @Positive long unitCostPaise, @Min(0) int taxRateBps) {}

    public record CreatePurchaseOrderRequest(@NotBlank String supplierCode, @NotBlank String warehouseCode, @NotEmpty @Valid List<PurchaseOrderItemInput> items) {}

    public record PurchaseOrderView(UUID id, String poNumber, String supplierName, String warehouseCode, String status, long totalPaise, long taxPaise, UUID journalEntryId) {}

    public record CreateInvoiceRequest(@NotBlank String invoiceType, @NotBlank String partyType, UUID partyId, @NotBlank String partyName, @Positive long subtotalPaise, @Min(0) long taxPaise, @NotNull LocalDate dueDate, String revenueOrExpenseAccountCode) {}

    public record InvoicePaymentRequest(@Positive long amountPaise, String paymentAccountCode) {}

    public record InvoiceView(UUID id, String invoiceNumber, String invoiceType, String partyType, String partyName, long subtotalPaise, long taxPaise, long totalPaise, long paidPaise, String status, LocalDate dueDate, UUID journalEntryId) {}

    public record DistributorView(UUID id, String code, String name, String territoryState, String territoryDistricts, String contactEmail, String phone, long creditLimitPaise, boolean active) {}

    public record CreateDistributorRequest(@NotBlank String code, @NotBlank String name, @NotBlank String territoryState, @NotBlank String territoryDistricts, String contactEmail, String phone, @Min(0) long creditLimitPaise) {}

    public record ErpOverviewResponse(
            long revenuePaise, long expensesPaise, long netProfitPaise, long cashAndBankPaise,
            long accountsReceivablePaise, long accountsPayablePaise, long inventoryValuationPaise,
            int lowStockSkuCount, long inceptionExpenditurePaise, long startupCapitalPaise,
            boolean accountingBalanced, boolean inventoryBalanced
    ) {}
}
