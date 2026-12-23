package com.heroine.ev.erp;

import com.heroine.ev.admin.AdminBusinessController;
import com.heroine.ev.common.security.HeroinePrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Provides strictly isolated, clearly labeled synthetic workspace data for authenticated
 * demo accounts ({@code principal.demo() == true}). Demo sessions never read or mutate real
 * production PostgreSQL tables, never send real Resend emails, and never trigger payments.
 */
@Service
public class DemoWorkspaceService {

    public static final String DEMO_BANNER = "DEMO DATA — NOT ACTUAL COMPANY FINANCIALS";

    private static final UUID DEMO_ID_1 = UUID.fromString("00000000-0000-4000-8000-00000000d001");
    private static final UUID DEMO_ID_2 = UUID.fromString("00000000-0000-4000-8000-00000000d002");
    private static final UUID DEMO_ID_3 = UUID.fromString("00000000-0000-4000-8000-00000000d003");
    private static final UUID DEMO_ID_4 = UUID.fromString("00000000-0000-4000-8000-00000000d004");

    public boolean isDemo(Authentication auth) {
        if (auth != null && auth.getPrincipal() instanceof HeroinePrincipal p) {
            return p.demo();
        }
        return false;
    }

    public boolean isDemo(HeroinePrincipal principal) {
        return principal != null && principal.demo();
    }

    public ErpDtos.ErpOverviewResponse overview() {
        return new ErpDtos.ErpOverviewResponse(
                48_50_000_00L,   // ₹48,50,000 demo revenue
                31_20_000_00L,   // ₹31,20,000 demo expenses
                17_30_000_00L,   // ₹17,30,000 demo net profit
                24_80_000_00L,   // ₹24,80,000 demo cash & bank
                6_40_000_00L,    // ₹6,40,000 demo AR
                3_90_000_00L,    // ₹3,90,000 demo AP
                19_60_000_00L,   // ₹19,60,000 demo inventory
                1,
                22_00_000_00L,
                40_00_000_00L,
                true,
                true
        );
    }

    public List<ErpDtos.AccountView> accounts() {
        return List.of(
                new ErpDtos.AccountView(DEMO_ID_1, "1010", "DEMO Cash & Bank (HDFC Sandbox)", "ASSET", "CURRENT_ASSET", "DEBIT", true, true),
                new ErpDtos.AccountView(DEMO_ID_2, "1200", "DEMO Inventory - EV Fleet", "ASSET", "CURRENT_ASSET", "DEBIT", true, true),
                new ErpDtos.AccountView(DEMO_ID_3, "4010", "DEMO Vehicle Sales Revenue", "INCOME", "OPERATING_REVENUE", "CREDIT", true, true),
                new ErpDtos.AccountView(DEMO_ID_4, "5010", "DEMO Cost of Vehicles Sold", "EXPENSE", "COGS", "DEBIT", true, true)
        );
    }

    public List<ErpDtos.JournalEntryView> journals() {
        return List.of(
                new ErpDtos.JournalEntryView(
                        DEMO_ID_1,
                        "DEMO-JV-0001",
                        LocalDate.now().minusDays(3),
                        LocalDate.now().toString().substring(0, 7),
                        "SALES_INVOICE",
                        "DEMO-INV-001",
                        DEMO_BANNER + " — Sample EV fleet sale (Bhubaneswar Demo)",
                        "POSTED",
                        null,
                        List.of(
                                new ErpDtos.JournalLineView(DEMO_ID_1, "1010", "DEMO Cash & Bank", "ASSET", 1_49_990_00L, 0L, "OPS", "Demo receipt"),
                                new ErpDtos.JournalLineView(DEMO_ID_2, "4010", "DEMO Vehicle Sales Revenue", "INCOME", 0L, 1_49_990_00L, "OPS", "Demo revenue")
                        )
                )
        );
    }

    public ErpDtos.TrialBalanceReport trialBalance() {
        List<ErpDtos.TrialBalanceRow> rows = List.of(
                new ErpDtos.TrialBalanceRow("1010", "DEMO Cash & Bank", "ASSET", 24_80_000_00L, 0L, 24_80_000_00L),
                new ErpDtos.TrialBalanceRow("1200", "DEMO Inventory - EV Fleet", "ASSET", 19_60_000_00L, 0L, 19_60_000_00L),
                new ErpDtos.TrialBalanceRow("4010", "DEMO Vehicle Sales Revenue", "INCOME", 0L, 48_50_000_00L, 48_50_000_00L),
                new ErpDtos.TrialBalanceRow("5010", "DEMO Cost of Vehicles Sold", "EXPENSE", 4_10_000_00L, 0L, 4_10_000_00L)
        );
        return new ErpDtos.TrialBalanceReport(48_50_000_00L, 48_50_000_00L, true, rows);
    }

    public ErpDtos.ProfitLossReport profitLoss(LocalDate from, LocalDate to) {
        LocalDate start = from != null ? from : LocalDate.now().withDayOfMonth(1);
        LocalDate end = to != null ? to : LocalDate.now();
        return new ErpDtos.ProfitLossReport(
                start, end,
                48_50_000_00L, 24_20_000_00L, 24_30_000_00L, 7_00_000_00L, 17_30_000_00L,
                List.of(new ErpDtos.TrialBalanceRow("4010", "DEMO Vehicle Sales Revenue", "INCOME", 0L, 48_50_000_00L, 48_50_000_00L)),
                List.of(new ErpDtos.TrialBalanceRow("5010", "DEMO Cost of Vehicles Sold", "EXPENSE", 31_20_000_00L, 0L, 31_20_000_00L))
        );
    }

    public ErpDtos.BalanceSheetReport balanceSheet() {
        return new ErpDtos.BalanceSheetReport(
                50_80_000_00L, 3_90_000_00L, 46_90_000_00L, 17_30_000_00L, true,
                List.of(new ErpDtos.TrialBalanceRow("1010", "DEMO Cash & Bank", "ASSET", 24_80_000_00L, 0L, 24_80_000_00L)),
                List.of(new ErpDtos.TrialBalanceRow("2010", "DEMO Accounts Payable", "LIABILITY", 0L, 3_90_000_00L, 3_90_000_00L)),
                List.of(new ErpDtos.TrialBalanceRow("3010", "DEMO Equity Capital", "EQUITY", 0L, 29_60_000_00L, 29_60_000_00L))
        );
    }

    public ErpDtos.CashFlowReport cashFlow() {
        return new ErpDtos.CashFlowReport(18_40_000_00L, -6_20_000_00L, 12_60_000_00L, 24_80_000_00L, 24_80_000_00L);
    }

    public ErpDtos.AccountingReconciliationReport accountingReconcile() {
        return new ErpDtos.AccountingReconciliationReport(true, List.of(
                new ErpDtos.ReconciliationCheck("DEMO Double-Entry Balance", true, DEMO_BANNER),
                new ErpDtos.ReconciliationCheck("DEMO Subledger Control", true, "Sandbox balanced")
        ));
    }

    public List<ErpDtos.CostCentreView> costCentres() {
        return List.of(
                new ErpDtos.CostCentreView(DEMO_ID_1, "DEMO-OPS", "DEMO Odisha Operations", DEMO_BANNER),
                new ErpDtos.CostCentreView(DEMO_ID_2, "DEMO-RD", "DEMO R&D & Homologation", DEMO_BANNER)
        );
    }

    public List<ErpDtos.InceptionExpenseView> inceptionExpenses() {
        return List.of(
                new ErpDtos.InceptionExpenseView(DEMO_ID_1, "DEMO-INC-001", LocalDate.now().minusDays(20),
                        "DEMO Vendor Odisha Pvt Ltd", DEMO_BANNER + " — Sample homologation fixture",
                        "HOMOLOGATION", "DEMO-RD", 8_50_000_00L, "BANK_TRANSFER", "DEMO-BILL-01", "VERIFIED", DEMO_ID_1)
        );
    }

    public List<ErpDtos.CapitalEntryView> capitalEntries() {
        return List.of(
                new ErpDtos.CapitalEntryView(DEMO_ID_1, "DEMO-CAP-001", LocalDate.now().minusDays(45),
                        "FOUNDER_EQUITY", "DEMO Seed Capital", 40_00_000_00L, DEMO_BANNER, DEMO_ID_1)
        );
    }

    public List<ErpDtos.BudgetRowView> budgets() {
        return List.of(
                new ErpDtos.BudgetRowView(DEMO_ID_1, "DEMO FY26 Odisha Launch", "2026-Q4", "DEMO-OPS",
                        "5010", "DEMO Operating Spend", "BASE", 25_00_000_00L, 18_50_000_00L, 6_50_000_00L, true, DEMO_BANNER)
        );
    }

    public ErpDtos.InceptionSummaryView inceptionSummary() {
        return new ErpDtos.InceptionSummaryView(
                22_00_000_00L, 18_50_000_00L, 18_50_000_00L, 3_50_000_00L,
                40_00_000_00L, 0L, 17_30_000_00L, 24_80_000_00L
        );
    }

    public List<ErpDtos.WarehouseView> warehouses() {
        return List.of(
                new ErpDtos.WarehouseView(DEMO_ID_1, "DEMO-WH-BBSR", "DEMO Bhubaneswar Central Hub", "Bhubaneswar", "Odisha", "CENTRAL", true),
                new ErpDtos.WarehouseView(DEMO_ID_2, "DEMO-WH-CTC", "DEMO Cuttack Distribution Point", "Cuttack", "Odisha", "REGIONAL", true)
        );
    }

    public List<ErpDtos.SkuView> skus() {
        return List.of(
                new ErpDtos.SkuView(DEMO_ID_1, "DEMO-HRN-PRIME", "DEMO Heroine Prime (Odisha Edition)", "VEHICLE", 1_05_000_00L, 1_49_990_00L, 500, 5, true),
                new ErpDtos.SkuView(DEMO_ID_2, "DEMO-BAT-4KWH", "DEMO LFP 4.0 kWh Battery Pack", "BATTERY", 38_000_00L, 52_000_00L, 1800, 8, true)
        );
    }

    public List<ErpDtos.StockBalanceView> stockBalances() {
        return List.of(
                new ErpDtos.StockBalanceView(DEMO_ID_1, "DEMO-WH-BBSR", "DEMO Bhubaneswar Central Hub", DEMO_ID_1, "DEMO-HRN-PRIME", "DEMO Heroine Prime", "VEHICLE", 14, 2, 0, 12, 14_70_000_00L, false),
                new ErpDtos.StockBalanceView(DEMO_ID_2, "DEMO-WH-CTC", "DEMO Cuttack Distribution Point", DEMO_ID_2, "DEMO-BAT-4KWH", "DEMO LFP 4.0 kWh Battery Pack", "BATTERY", 5, 1, 0, 4, 1_90_000_00L, true)
        );
    }

    public ErpDtos.InventoryReconciliationReport inventoryReconcile() {
        return new ErpDtos.InventoryReconciliationReport(true, List.of(
                new ErpDtos.ReconciliationCheck("DEMO Stock Ledger Match", true, DEMO_BANNER)
        ));
    }

    public List<ErpDtos.SupplierView> suppliers() {
        return List.of(
                new ErpDtos.SupplierView(DEMO_ID_1, "DEMO-SUP-01", "DEMO Kalinga Powertrain Components", "Demo Contact", "demo.supplier@heroineev.com", "+91-9000000001", "21AAACD0000A1Z5", 30, "ACTIVE")
        );
    }

    public List<ErpDtos.PurchaseOrderView> purchaseOrders() {
        return List.of(
                new ErpDtos.PurchaseOrderView(DEMO_ID_1, "DEMO-PO-001", "DEMO Kalinga Powertrain Components", "DEMO-WH-BBSR", "APPROVED", 10_50_000_00L, 52_500_00L, DEMO_ID_1)
        );
    }

    public List<ErpDtos.InvoiceView> invoices() {
        return List.of(
                new ErpDtos.InvoiceView(DEMO_ID_1, "DEMO-INV-001", "SALES", "DEALER", "DEMO Bhubaneswar Experience", 1_42_848_00L, 7_142_00L, 1_49_990_00L, 1_49_990_00L, "PAID", LocalDate.now().plusDays(15), DEMO_ID_1)
        );
    }

    public List<ErpDtos.DistributorView> distributors() {
        return List.of(
                new ErpDtos.DistributorView(DEMO_ID_1, "DEMO-DIST-OD-01", "DEMO Coastal Odisha Mobility Distributors", "Odisha", "Khordha, Cuttack, Puri", "demo.distributor@heroineev.com", "+91-9000000002", 25_00_000_00L, true)
        );
    }

    public ErpDtos.DistributorView demoDistributor() {
        return distributors().getFirst();
    }

    public AdminBusinessController.DashboardSummaryView adminDashboardSummary() {
        return new AdminBusinessController.DashboardSummaryView(
                12L, 4L, 3L, 2L, 2L, 1L, 0L,
                5L, 3L,
                2L, 4L, 0L,
                1L, 1L,
                0L, 0L,
                List.of()
        );
    }

    // Simulated non-persisting write responses for demo sandbox exploration
    public ErpDtos.AccountView simulateCreateAccount(ErpDtos.CreateAccountRequest req) {
        return new ErpDtos.AccountView(UUID.randomUUID(), req.code(), "[DEMO] " + req.name(), req.accountType(), req.subType(), req.normalBalance(), false, true);
    }

    public ErpDtos.JournalEntryView simulatePostJournal(ErpDtos.CreateJournalRequest req) {
        return new ErpDtos.JournalEntryView(UUID.randomUUID(), "DEMO-JV-SIM", req.postingDate(), req.postingDate().toString().substring(0, 7), req.sourceType(), req.reference(), "[DEMO SANDBOX] " + req.description(), "POSTED", null, List.of());
    }

    public ErpDtos.InceptionExpenseView simulateRecordExpense(ErpDtos.CreateInceptionExpenseRequest req) {
        return new ErpDtos.InceptionExpenseView(UUID.randomUUID(), "DEMO-INC-SIM", req.expenseDate(), req.vendorName(), "[DEMO] " + req.description(), req.category(), req.costCentreCode(), req.amountPaise(), req.paymentSource(), req.invoiceRef(), "PENDING", null);
    }

    public ErpDtos.CapitalEntryView simulateRecordCapital(ErpDtos.CreateCapitalRequest req) {
        return new ErpDtos.CapitalEntryView(UUID.randomUUID(), "DEMO-CAP-SIM", req.entryDate(), req.capitalType(), req.sourceName(), req.amountPaise(), "[DEMO] " + req.notes(), null);
    }

    public ErpDtos.BudgetRowView simulateCreateBudget(ErpDtos.CreateBudgetRequest req) {
        return new ErpDtos.BudgetRowView(UUID.randomUUID(), "[DEMO] " + req.budgetName(), req.periodCode(), req.costCentreCode(), req.accountCode(), "DEMO Account", req.scenario(), req.budgetPaise(), 0L, req.budgetPaise(), true, req.notes());
    }

    public ErpDtos.WarehouseView simulateCreateWarehouse(ErpDtos.CreateWarehouseRequest req) {
        return new ErpDtos.WarehouseView(UUID.randomUUID(), req.code(), "[DEMO] " + req.name(), req.city(), req.state(), req.warehouseType(), true);
    }

    public ErpDtos.SkuView simulateCreateSku(ErpDtos.CreateSkuRequest req) {
        return new ErpDtos.SkuView(UUID.randomUUID(), req.skuCode(), "[DEMO] " + req.name(), req.category(), req.unitCostPaise(), req.sellingPricePaise(), req.taxRateBps(), req.reorderThreshold(), req.serialTracked());
    }

    public ErpDtos.StockBalanceView simulateMovement(ErpDtos.StockMovementRequest req) {
        return new ErpDtos.StockBalanceView(DEMO_ID_1, req.warehouseCode(), "DEMO Warehouse", DEMO_ID_1, req.skuCode(), "DEMO SKU", "VEHICLE", Math.max(0, 10 + req.deltaOnHand()), 0, 0, Math.max(0, 10 + req.deltaOnHand()), 0L, false);
    }

    public ErpDtos.SupplierView simulateCreateSupplier(ErpDtos.CreateSupplierRequest req) {
        return new ErpDtos.SupplierView(UUID.randomUUID(), req.code(), "[DEMO] " + req.name(), req.contactName(), req.email(), req.phone(), req.gstin(), req.paymentTermsDays(), "ACTIVE");
    }

    public ErpDtos.PurchaseOrderView simulateCreatePurchaseOrder(ErpDtos.CreatePurchaseOrderRequest req) {
        return new ErpDtos.PurchaseOrderView(UUID.randomUUID(), "DEMO-PO-SIM", req.supplierCode(), req.warehouseCode(), "DRAFT", 1_00_000_00L, 5_000_00L, null);
    }

    public ErpDtos.InvoiceView simulateCreateInvoice(ErpDtos.CreateInvoiceRequest req) {
        return new ErpDtos.InvoiceView(UUID.randomUUID(), "DEMO-INV-SIM", req.invoiceType(), req.partyType(), "[DEMO] " + req.partyName(), req.subtotalPaise(), req.taxPaise(), req.subtotalPaise() + req.taxPaise(), 0L, "ISSUED", req.dueDate(), null);
    }

    public ErpDtos.DistributorView simulateCreateDistributor(ErpDtos.CreateDistributorRequest req) {
        return new ErpDtos.DistributorView(UUID.randomUUID(), req.code(), "[DEMO] " + req.name(), req.territoryState(), req.territoryDistricts(), req.contactEmail(), req.phone(), req.creditLimitPaise(), true);
    }
}
