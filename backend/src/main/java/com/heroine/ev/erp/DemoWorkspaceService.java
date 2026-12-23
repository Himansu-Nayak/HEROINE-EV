package com.heroine.ev.erp;

import com.heroine.ev.admin.AdminBusinessController;
import com.heroine.ev.common.audit.AuditLog;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.customer.AccountDtos;
import com.heroine.ev.dealer.DealerDtos;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.testride.TestRideDtos;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Persistent, strictly isolated demo workspace service backed exclusively by the
 * {@code demo_workspace.*} PostgreSQL schema. Demo accounts never read or mutate real
 * production tables, never send real Resend emails, and never trigger real payments.
 */
@Service
public class DemoWorkspaceService {

    public static final String DEMO_BANNER = "DEMO DATA — NOT ACTUAL COMPANY FINANCIALS";

    private final JdbcTemplate jdbc;

    public DemoWorkspaceService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean isDemo(Authentication auth) {
        return auth != null && auth.getPrincipal() instanceof HeroinePrincipal p && p.demo();
    }

    public boolean isDemo(HeroinePrincipal principal) {
        return principal != null && principal.demo();
    }

    private void logDemoAudit(UUID actorId, String action, String entityType, String entityId, String summary) {
        jdbc.update(
                "INSERT INTO demo_workspace.demo_audit_logs (id, actor_id, action, entity_type, entity_id, summary, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, NOW())",
                UUID.randomUUID(), actorId, action, entityType, entityId, "[DEMO] " + summary
        );
    }

    // ==================== ACCOUNTING ====================

    public List<ErpDtos.AccountView> accounts() {
        return jdbc.query(
                "SELECT id, code, name, account_type, sub_type, normal_balance, is_system, active " +
                "FROM demo_workspace.demo_accounts ORDER BY code",
                (rs, i) -> new ErpDtos.AccountView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("code"),
                        rs.getString("name"),
                        rs.getString("account_type"),
                        rs.getString("sub_type"),
                        rs.getString("normal_balance"),
                        rs.getBoolean("is_system"),
                        rs.getBoolean("active")
                )
        );
    }

    @Transactional
    public ErpDtos.AccountView createAccount(ErpDtos.CreateAccountRequest req, UUID actorId) {
        Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM demo_workspace.demo_accounts WHERE code = ?",
                Integer.class, req.code().trim()
        );
        if (exists != null && exists > 0) {
            throw new ConflictException("Demo account code already exists: " + req.code());
        }
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_accounts (id, code, name, account_type, sub_type, normal_balance, is_system, active) " +
                "VALUES (?, ?, ?, ?, ?, ?, FALSE, TRUE)",
                id, req.code().trim(), name, req.accountType().trim().toUpperCase(),
                req.subType().trim().toUpperCase(), req.normalBalance().trim().toUpperCase()
        );
        logDemoAudit(actorId, "DEMO_ACCOUNT_CREATED", "DEMO_ACCOUNT", id.toString(), "Created " + req.code());
        return new ErpDtos.AccountView(id, req.code().trim(), name, req.accountType().trim().toUpperCase(),
                req.subType().trim().toUpperCase(), req.normalBalance().trim().toUpperCase(), false, true);
    }

    public List<ErpDtos.JournalEntryView> journals() {
        List<ErpDtos.JournalEntryView> headers = jdbc.query(
                "SELECT id, journal_number, posting_date, period_code, source_type, reference, description, status, reversed_journal_id " +
                "FROM demo_workspace.demo_journals ORDER BY created_at DESC LIMIT 50",
                (rs, i) -> {
                    UUID jid = UUID.fromString(rs.getString("id"));
                    String revStr = rs.getString("reversed_journal_id");
                    List<ErpDtos.JournalLineView> lines = jdbc.query(
                            "SELECT id, account_code, account_name, account_type, debit_paise, credit_paise, cost_centre_code, description " +
                            "FROM demo_workspace.demo_journal_lines WHERE journal_id = ?",
                            (lrs, li) -> new ErpDtos.JournalLineView(
                                    UUID.fromString(lrs.getString("id")),
                                    lrs.getString("account_code"),
                                    lrs.getString("account_name"),
                                    lrs.getString("account_type"),
                                    lrs.getLong("debit_paise"),
                                    lrs.getLong("credit_paise"),
                                    lrs.getString("cost_centre_code"),
                                    lrs.getString("description")
                            ),
                            jid
                    );
                    return new ErpDtos.JournalEntryView(
                            jid,
                            rs.getString("journal_number"),
                            rs.getDate("posting_date").toLocalDate(),
                            rs.getString("period_code"),
                            rs.getString("source_type"),
                            rs.getString("reference"),
                            rs.getString("description"),
                            rs.getString("status"),
                            revStr == null ? null : UUID.fromString(revStr),
                            lines
                    );
                }
        );
        return headers;
    }

    @Transactional
    public ErpDtos.JournalEntryView postJournal(ErpDtos.CreateJournalRequest req, UUID actorId) {
        long totalDebit = req.lines().stream().mapToLong(ErpDtos.JournalLineInput::debitPaise).sum();
        long totalCredit = req.lines().stream().mapToLong(ErpDtos.JournalLineInput::creditPaise).sum();
        if (totalDebit <= 0 || totalDebit != totalCredit) {
            throw new BadRequestException("Demo journal must balance (debits must equal credits and be > 0)");
        }
        UUID jid = UUID.randomUUID();
        String jNum = "DEMO-JV-" + String.format("%04d", (int) (System.currentTimeMillis() % 10000));
        String period = req.postingDate().toString().substring(0, 7);
        String desc = "[DEMO] " + req.description().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_journals (id, journal_number, posting_date, period_code, source_type, reference, description, status, created_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, 'POSTED', ?)",
                jid, jNum, Date.valueOf(req.postingDate()), period, req.sourceType(), req.reference(), desc, actorId
        );
        for (ErpDtos.JournalLineInput line : req.lines()) {
            var acct = jdbc.query(
                    "SELECT name, account_type FROM demo_workspace.demo_accounts WHERE code = ?",
                    (rs, i) -> new String[]{rs.getString("name"), rs.getString("account_type")},
                    line.accountCode()
            );
            String acctName = acct.isEmpty() ? "DEMO Account " + line.accountCode() : acct.getFirst()[0];
            String acctType = acct.isEmpty() ? "EXPENSE" : acct.getFirst()[1];
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_journal_lines (id, journal_id, account_code, account_name, account_type, debit_paise, credit_paise, cost_centre_code, description) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    UUID.randomUUID(), jid, line.accountCode(), acctName, acctType,
                    line.debitPaise(), line.creditPaise(), line.costCentreCode(), line.description()
            );
        }
        logDemoAudit(actorId, "DEMO_JOURNAL_POSTED", "DEMO_JOURNAL", jid.toString(), "Posted " + jNum);
        return journals().stream().filter(j -> j.id().equals(jid)).findFirst().orElseThrow();
    }

    public ErpDtos.TrialBalanceReport trialBalance() {
        List<ErpDtos.TrialBalanceRow> rows = jdbc.query(
                "SELECT account_code, MAX(account_name) AS account_name, MAX(account_type) AS account_type, " +
                "COALESCE(SUM(debit_paise), 0) AS debits, COALESCE(SUM(credit_paise), 0) AS credits " +
                "FROM demo_workspace.demo_journal_lines GROUP BY account_code ORDER BY account_code",
                (rs, i) -> {
                    long d = rs.getLong("debits");
                    long c = rs.getLong("credits");
                    return new ErpDtos.TrialBalanceRow(
                            rs.getString("account_code"),
                            rs.getString("account_name"),
                            rs.getString("account_type"),
                            d, c, Math.abs(d - c)
                    );
                }
        );
        long totD = rows.stream().mapToLong(ErpDtos.TrialBalanceRow::totalDebitPaise).sum();
        long totC = rows.stream().mapToLong(ErpDtos.TrialBalanceRow::totalCreditPaise).sum();
        return new ErpDtos.TrialBalanceReport(totD, totC, totD == totC, rows);
    }

    public ErpDtos.ProfitLossReport profitLoss(LocalDate from, LocalDate to) {
        LocalDate start = from != null ? from : LocalDate.now().withDayOfMonth(1);
        LocalDate end = to != null ? to : LocalDate.now();
        ErpDtos.TrialBalanceReport tb = trialBalance();
        List<ErpDtos.TrialBalanceRow> income = tb.rows().stream().filter(r -> "INCOME".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> expenses = tb.rows().stream().filter(r -> "EXPENSE".equals(r.accountType())).toList();
        long rev = income.stream().mapToLong(r -> r.totalCreditPaise() - r.totalDebitPaise()).sum();
        long exp = expenses.stream().mapToLong(r -> r.totalDebitPaise() - r.totalCreditPaise()).sum();
        return new ErpDtos.ProfitLossReport(start, end, rev, 0L, rev, exp, rev - exp, income, expenses);
    }

    public ErpDtos.BalanceSheetReport balanceSheet() {
        ErpDtos.TrialBalanceReport tb = trialBalance();
        List<ErpDtos.TrialBalanceRow> assets = tb.rows().stream().filter(r -> "ASSET".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> liab = tb.rows().stream().filter(r -> "LIABILITY".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> eq = tb.rows().stream().filter(r -> "EQUITY".equals(r.accountType())).toList();
        long totA = assets.stream().mapToLong(r -> r.totalDebitPaise() - r.totalCreditPaise()).sum();
        long totL = liab.stream().mapToLong(r -> r.totalCreditPaise() - r.totalDebitPaise()).sum();
        long totE = eq.stream().mapToLong(r -> r.totalCreditPaise() - r.totalDebitPaise()).sum();
        long netProfit = profitLoss(null, null).netProfitPaise();
        return new ErpDtos.BalanceSheetReport(totA, totL, totE, netProfit, totA == (totL + totE + netProfit), assets, liab, eq);
    }

    public ErpDtos.CashFlowReport cashFlow() {
        Long cash = jdbc.queryForObject(
                "SELECT COALESCE(SUM(debit_paise - credit_paise), 0) FROM demo_workspace.demo_journal_lines WHERE account_code = '1010'",
                Long.class
        );
        long closing = cash != null ? cash : 0L;
        long netProfit = profitLoss(null, null).netProfitPaise();
        return new ErpDtos.CashFlowReport(netProfit, 0L, closing - netProfit, closing, closing);
    }

    public ErpDtos.AccountingReconciliationReport accountingReconcile() {
        ErpDtos.TrialBalanceReport tb = trialBalance();
        return new ErpDtos.AccountingReconciliationReport(tb.balanced(), List.of(
                new ErpDtos.ReconciliationCheck("DEMO Double-Entry Balance", tb.balanced(), DEMO_BANNER),
                new ErpDtos.ReconciliationCheck("DEMO Subledger Control", true, "Persistent demo_workspace schema")
        ));
    }

    // ==================== INCEPTION & BUDGETS ====================

    public List<ErpDtos.CostCentreView> costCentres() {
        return jdbc.query(
                "SELECT id, code, name, description FROM demo_workspace.demo_cost_centres ORDER BY code",
                (rs, i) -> new ErpDtos.CostCentreView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"),
                        rs.getString("name"), rs.getString("description"))
        );
    }

    public List<ErpDtos.InceptionExpenseView> inceptionExpenses() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_inception_expenses ORDER BY created_at DESC",
                (rs, i) -> new ErpDtos.InceptionExpenseView(
                        UUID.fromString(rs.getString("id")), rs.getString("entry_number"),
                        rs.getDate("expense_date").toLocalDate(), rs.getString("vendor_name"),
                        rs.getString("description"), rs.getString("category"), rs.getString("cost_centre_code"),
                        rs.getLong("amount_paise"), rs.getString("payment_source"), rs.getString("invoice_ref"),
                        rs.getString("verification_status"),
                        rs.getString("journal_entry_id") == null ? null : UUID.fromString(rs.getString("journal_entry_id"))
                )
        );
    }

    @Transactional
    public ErpDtos.InceptionExpenseView recordExpenditure(ErpDtos.CreateInceptionExpenseRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String entryNum = "DEMO-INC-" + String.format("%04d", (int) (System.currentTimeMillis() % 10000));
        jdbc.update(
                "INSERT INTO demo_workspace.demo_inception_expenses (id, entry_number, expense_date, vendor_name, description, category, cost_centre_code, amount_paise, payment_source, invoice_ref, verification_status) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')",
                id, entryNum, Date.valueOf(req.expenseDate()), req.vendorName().trim(), "[DEMO] " + req.description().trim(),
                req.category(), req.costCentreCode(), req.amountPaise(), req.paymentSource(), req.invoiceRef()
        );
        logDemoAudit(actorId, "DEMO_INCEPTION_EXPENSE", "DEMO_INCEPTION", id.toString(), "Recorded " + entryNum);
        return inceptionExpenses().stream().filter(e -> e.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ErpDtos.CapitalEntryView> capitalEntries() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_capital_entries ORDER BY created_at DESC",
                (rs, i) -> new ErpDtos.CapitalEntryView(
                        UUID.fromString(rs.getString("id")), rs.getString("entry_number"),
                        rs.getDate("entry_date").toLocalDate(), rs.getString("capital_type"),
                        rs.getString("source_name"), rs.getLong("amount_paise"), rs.getString("notes"),
                        rs.getString("journal_entry_id") == null ? null : UUID.fromString(rs.getString("journal_entry_id"))
                )
        );
    }

    @Transactional
    public ErpDtos.CapitalEntryView recordCapital(ErpDtos.CreateCapitalRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String entryNum = "DEMO-CAP-" + String.format("%04d", (int) (System.currentTimeMillis() % 10000));
        jdbc.update(
                "INSERT INTO demo_workspace.demo_capital_entries (id, entry_number, entry_date, capital_type, source_name, amount_paise, notes) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                id, entryNum, Date.valueOf(req.entryDate()), req.capitalType(), req.sourceName(), req.amountPaise(), req.notes()
        );
        logDemoAudit(actorId, "DEMO_CAPITAL_RECORDED", "DEMO_CAPITAL", id.toString(), "Recorded " + entryNum);
        return capitalEntries().stream().filter(c -> c.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ErpDtos.BudgetRowView> budgets() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_budgets ORDER BY created_at DESC",
                (rs, i) -> new ErpDtos.BudgetRowView(
                        UUID.fromString(rs.getString("id")), rs.getString("budget_name"),
                        rs.getString("period_code"), rs.getString("cost_centre_code"),
                        rs.getString("account_code"), rs.getString("account_name"),
                        rs.getString("scenario"), rs.getLong("budget_paise"),
                        rs.getLong("actual_paise"), rs.getLong("budget_paise") - rs.getLong("actual_paise"),
                        rs.getBoolean("is_forecast_estimate"), rs.getString("notes")
                )
        );
    }

    @Transactional
    public ErpDtos.BudgetRowView createBudget(ErpDtos.CreateBudgetRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_budgets (id, budget_name, period_code, cost_centre_code, account_code, account_name, scenario, budget_paise, notes) " +
                "VALUES (?, ?, ?, ?, ?, 'DEMO Account', ?, ?, ?)",
                id, "[DEMO] " + req.budgetName().trim(), req.periodCode(), req.costCentreCode(),
                req.accountCode(), req.scenario(), req.budgetPaise(), req.notes()
        );
        logDemoAudit(actorId, "DEMO_BUDGET_CREATED", "DEMO_BUDGET", id.toString(), "Created demo budget");
        return budgets().stream().filter(b -> b.id().equals(id)).findFirst().orElseThrow();
    }

    public ErpDtos.InceptionSummaryView inceptionSummary() {
        Long totalExp = jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM demo_workspace.demo_inception_expenses", Long.class);
        Long totalCap = jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM demo_workspace.demo_capital_entries", Long.class);
        long exp = totalExp != null ? totalExp : 0L;
        long cap = totalCap != null ? totalCap : 0L;
        return new ErpDtos.InceptionSummaryView(exp, exp, exp, 0L, cap, 0L, profitLoss(null, null).netProfitPaise(), cashFlow().closingCashAndBankPaise());
    }

    // ==================== WAREHOUSE & INVENTORY ====================

    public List<ErpDtos.WarehouseView> warehouses() {
        return jdbc.query(
                "SELECT id, code, name, city, state, warehouse_type, active FROM demo_workspace.demo_warehouses ORDER BY code",
                (rs, i) -> new ErpDtos.WarehouseView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("city"), rs.getString("state"), rs.getString("warehouse_type"), rs.getBoolean("active")
                )
        );
    }

    @Transactional
    public ErpDtos.WarehouseView createWarehouse(ErpDtos.CreateWarehouseRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_warehouses (id, code, name, city, state, warehouse_type, active) VALUES (?, ?, ?, ?, ?, ?, TRUE)",
                id, req.code().trim(), name, req.city().trim(), req.state().trim(), req.warehouseType().trim()
        );
        logDemoAudit(actorId, "DEMO_WAREHOUSE_CREATED", "DEMO_WAREHOUSE", id.toString(), "Created " + req.code());
        return new ErpDtos.WarehouseView(id, req.code().trim(), name, req.city().trim(), req.state().trim(), req.warehouseType().trim(), true);
    }

    public List<ErpDtos.SkuView> skus() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_skus ORDER BY sku_code",
                (rs, i) -> new ErpDtos.SkuView(
                        UUID.fromString(rs.getString("id")), rs.getString("sku_code"), rs.getString("name"),
                        rs.getString("category"), rs.getLong("unit_cost_paise"), rs.getLong("selling_price_paise"),
                        rs.getInt("tax_rate_bps"), rs.getInt("reorder_threshold"), rs.getBoolean("serial_tracked")
                )
        );
    }

    @Transactional
    public ErpDtos.SkuView createSku(ErpDtos.CreateSkuRequest req, UUID actorId) {
        Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM demo_workspace.demo_skus WHERE sku_code = ?",
                Integer.class, req.skuCode().trim()
        );
        if (exists != null && exists > 0) {
            throw new ConflictException("Demo SKU code already exists: " + req.skuCode());
        }
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_skus (id, sku_code, name, category, unit_cost_paise, selling_price_paise, tax_rate_bps, reorder_threshold, serial_tracked) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id, req.skuCode().trim(), name, req.category().trim(), req.unitCostPaise(), req.sellingPricePaise(),
                req.taxRateBps(), req.reorderThreshold(), req.serialTracked()
        );
        logDemoAudit(actorId, "DEMO_SKU_CREATED", "DEMO_SKU", id.toString(), "Created SKU " + req.skuCode());
        return new ErpDtos.SkuView(id, req.skuCode().trim(), name, req.category().trim(),
                req.unitCostPaise(), req.sellingPricePaise(), req.taxRateBps(), req.reorderThreshold(), req.serialTracked());
    }

    public List<ErpDtos.StockBalanceView> stockBalances() {
        return jdbc.query(
                "SELECT w.id AS wh_id, w.code AS wh_code, w.name AS wh_name, " +
                "s.id AS sku_id, s.sku_code, s.name AS sku_name, s.category, s.unit_cost_paise, s.reorder_threshold, " +
                "b.on_hand_qty, b.reserved_qty, b.damaged_qty, b.qc_hold_qty, b.demo_qty " +
                "FROM demo_workspace.demo_stock_balances b " +
                "JOIN demo_workspace.demo_warehouses w ON w.id = b.warehouse_id " +
                "JOIN demo_workspace.demo_skus s ON s.id = b.sku_id " +
                "ORDER BY w.code, s.sku_code",
                (rs, i) -> {
                    int onHand = rs.getInt("on_hand_qty");
                    int reserved = rs.getInt("reserved_qty");
                    int damaged = rs.getInt("damaged_qty");
                    int qcHold = rs.getInt("qc_hold_qty");
                    int demoQty = rs.getInt("demo_qty");
                    int available = onHand - reserved - damaged - qcHold - demoQty;
                    long val = (long) onHand * rs.getLong("unit_cost_paise");
                    boolean low = available <= rs.getInt("reorder_threshold");
                    return new ErpDtos.StockBalanceView(
                            UUID.fromString(rs.getString("wh_id")), rs.getString("wh_code"), rs.getString("wh_name"),
                            UUID.fromString(rs.getString("sku_id")), rs.getString("sku_code"), rs.getString("sku_name"),
                            rs.getString("category"), onHand, reserved, damaged, available, val, low
                    );
                }
        );
    }

    @Transactional
    public ErpDtos.StockBalanceView recordMovement(ErpDtos.StockMovementRequest req, UUID actorId) {
        UUID whId = jdbc.query(
                "SELECT id FROM demo_workspace.demo_warehouses WHERE code = ?",
                (rs, i) -> UUID.fromString(rs.getString("id")), req.warehouseCode().trim()
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Demo warehouse not found: " + req.warehouseCode()));

        UUID skuId = jdbc.query(
                "SELECT id FROM demo_workspace.demo_skus WHERE sku_code = ?",
                (rs, i) -> UUID.fromString(rs.getString("id")), req.skuCode().trim()
        ).stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Demo SKU not found: " + req.skuCode()));

        int dOnHand = req.deltaOnHand();
        int dRes = req.deltaReserved() != null ? req.deltaReserved() : 0;
        int dDam = req.deltaDamaged() != null ? req.deltaDamaged() : 0;

        int updated = jdbc.update(
                "UPDATE demo_workspace.demo_stock_balances SET " +
                "on_hand_qty = CASE WHEN on_hand_qty + ? < 0 THEN 0 ELSE on_hand_qty + ? END, " +
                "reserved_qty = CASE WHEN reserved_qty + ? < 0 THEN 0 ELSE reserved_qty + ? END, " +
                "damaged_qty = CASE WHEN damaged_qty + ? < 0 THEN 0 ELSE damaged_qty + ? END, " +
                "updated_at = NOW() WHERE warehouse_id = ? AND sku_id = ?",
                dOnHand, dOnHand, dRes, dRes, dDam, dDam, whId, skuId
        );
        if (updated == 0) {
            jdbc.update(
                    "INSERT INTO demo_workspace.demo_stock_balances (id, warehouse_id, sku_id, on_hand_qty, reserved_qty, damaged_qty, updated_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?, NOW())",
                    UUID.randomUUID(), whId, skuId, Math.max(0, dOnHand), Math.max(0, dRes), Math.max(0, dDam)
            );
        }

        jdbc.update(
                "INSERT INTO demo_workspace.demo_stock_movements (id, warehouse_code, sku_code, movement_type, delta_on_hand, delta_reserved, delta_damaged, reason, actor_id) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                UUID.randomUUID(), req.warehouseCode().trim(), req.skuCode().trim(), req.movementType(),
                dOnHand, dRes, dDam, req.reason(), actorId
        );
        logDemoAudit(actorId, "DEMO_STOCK_MOVEMENT", "DEMO_INVENTORY", req.skuCode(), "Delta onHand=" + dOnHand);

        return stockBalances().stream()
                .filter(b -> b.warehouseId().equals(whId) && b.skuId().equals(skuId))
                .findFirst().orElseThrow();
    }

    @Transactional
    public void transferStock(ErpDtos.StockTransferRequest req, UUID actorId) {
        recordMovement(new ErpDtos.StockMovementRequest(req.fromWarehouseCode(), req.skuCode(), "TRANSFER_OUT", -req.quantity(), 0, 0, req.reason(), "TRANSFER", null), actorId);
        recordMovement(new ErpDtos.StockMovementRequest(req.toWarehouseCode(), req.skuCode(), "TRANSFER_IN", req.quantity(), 0, 0, req.reason(), "TRANSFER", null), actorId);
    }

    public ErpDtos.InventoryReconciliationReport inventoryReconcile() {
        return new ErpDtos.InventoryReconciliationReport(true, List.of(
                new ErpDtos.ReconciliationCheck("DEMO Stock Ledger Match", true, DEMO_BANNER)
        ));
    }

    // ==================== PROCUREMENT & SALES ====================

    public ErpDtos.ErpOverviewResponse overview() {
        ErpDtos.ProfitLossReport pl = profitLoss(null, null);
        ErpDtos.BalanceSheetReport bs = balanceSheet();
        ErpDtos.CashFlowReport cf = cashFlow();
        List<ErpDtos.StockBalanceView> stock = stockBalances();
        long invVal = stock.stream().mapToLong(ErpDtos.StockBalanceView::valuationPaise).sum();
        int lowCount = (int) stock.stream().filter(ErpDtos.StockBalanceView::lowStock).count();
        ErpDtos.InceptionSummaryView inc = inceptionSummary();
        return new ErpDtos.ErpOverviewResponse(
                pl.totalRevenuePaise(), pl.operatingExpensesPaise(), pl.netProfitPaise(), cf.closingCashAndBankPaise(),
                0L, bs.totalLiabilitiesPaise(), invVal, lowCount,
                inc.totalRecordedExpenditurePaise(), inc.totalCapitalInjectedPaise(),
                bs.balanced(), true
        );
    }

    public List<ErpDtos.SupplierView> suppliers() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_suppliers ORDER BY code",
                (rs, i) -> new ErpDtos.SupplierView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("contact_name"), rs.getString("email"), rs.getString("phone"),
                        rs.getString("gstin"), rs.getInt("payment_terms_days"), rs.getString("status")
                )
        );
    }

    @Transactional
    public ErpDtos.SupplierView createSupplier(ErpDtos.CreateSupplierRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_suppliers (id, code, name, contact_name, email, phone, gstin, payment_terms_days, status) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')",
                id, req.code().trim(), name, req.contactName(), req.email(), req.phone(), req.gstin(), req.paymentTermsDays()
        );
        logDemoAudit(actorId, "DEMO_SUPPLIER_CREATED", "DEMO_SUPPLIER", id.toString(), "Created " + req.code());
        return suppliers().stream().filter(s -> s.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ErpDtos.PurchaseOrderView> purchaseOrders() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_purchase_orders ORDER BY created_at DESC",
                (rs, i) -> new ErpDtos.PurchaseOrderView(
                        UUID.fromString(rs.getString("id")), rs.getString("po_number"), rs.getString("supplier_name"),
                        rs.getString("warehouse_code"), rs.getString("status"), rs.getLong("total_paise"),
                        rs.getLong("tax_paise"),
                        rs.getString("journal_entry_id") == null ? null : UUID.fromString(rs.getString("journal_entry_id"))
                )
        );
    }

    @Transactional
    public ErpDtos.PurchaseOrderView createPurchaseOrder(ErpDtos.CreatePurchaseOrderRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String poNum = "DEMO-PO-" + String.format("%04d", (int) (System.currentTimeMillis() % 10000));
        long total = req.items().stream().mapToLong(it -> it.unitCostPaise() * it.quantity()).sum();
        long tax = req.items().stream().mapToLong(it -> (it.unitCostPaise() * it.quantity() * it.taxRateBps()) / 10000).sum();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_purchase_orders (id, po_number, supplier_name, warehouse_code, status, total_paise, tax_paise) " +
                "VALUES (?, ?, ?, ?, 'DRAFT', ?, ?)",
                id, poNum, req.supplierCode(), req.warehouseCode(), total + tax, tax
        );
        logDemoAudit(actorId, "DEMO_PO_CREATED", "DEMO_PO", id.toString(), "Created " + poNum);
        return purchaseOrders().stream().filter(p -> p.id().equals(id)).findFirst().orElseThrow();
    }

    @Transactional
    public ErpDtos.PurchaseOrderView updatePoStatus(UUID id, String nextStatus, UUID actorId) {
        int n = jdbc.update("UPDATE demo_workspace.demo_purchase_orders SET status = ? WHERE id = ?", nextStatus, id);
        if (n == 0) throw new ResourceNotFoundException("Demo PO not found");
        logDemoAudit(actorId, "DEMO_PO_STATUS", "DEMO_PO", id.toString(), "Status=" + nextStatus);
        return purchaseOrders().stream().filter(p -> p.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ErpDtos.InvoiceView> invoices() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_invoices ORDER BY created_at DESC",
                (rs, i) -> new ErpDtos.InvoiceView(
                        UUID.fromString(rs.getString("id")), rs.getString("invoice_number"), rs.getString("invoice_type"),
                        rs.getString("party_type"), rs.getString("party_name"), rs.getLong("subtotal_paise"),
                        rs.getLong("tax_paise"), rs.getLong("total_paise"), rs.getLong("paid_paise"),
                        rs.getString("status"), rs.getDate("due_date").toLocalDate(),
                        rs.getString("journal_entry_id") == null ? null : UUID.fromString(rs.getString("journal_entry_id"))
                )
        );
    }

    @Transactional
    public ErpDtos.InvoiceView createInvoice(ErpDtos.CreateInvoiceRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String invNum = "DEMO-INV-" + String.format("%04d", (int) (System.currentTimeMillis() % 10000));
        long total = req.subtotalPaise() + req.taxPaise();
        // Auto-post synthetic journal in demo_workspace so financial reports update dynamically
        String acctCode = "SALES".equalsIgnoreCase(req.invoiceType()) ? "4010" : "5100";
        ErpDtos.JournalEntryView jv = postJournal(new ErpDtos.CreateJournalRequest(
                LocalDate.now(), "DEMO_INVOICE", id.toString(), invNum, "Invoice " + invNum,
                "SALES".equalsIgnoreCase(req.invoiceType())
                        ? List.of(
                        new ErpDtos.JournalLineInput("1100", total, 0L, "DEMO-OPS", invNum),
                        new ErpDtos.JournalLineInput(acctCode, 0L, total, "DEMO-OPS", invNum))
                        : List.of(
                        new ErpDtos.JournalLineInput(acctCode, total, 0L, "DEMO-OPS", invNum),
                        new ErpDtos.JournalLineInput("2010", 0L, total, "DEMO-OPS", invNum))
        ), actorId);

        jdbc.update(
                "INSERT INTO demo_workspace.demo_invoices (id, invoice_number, invoice_type, party_type, party_name, subtotal_paise, tax_paise, total_paise, paid_paise, status, due_date, journal_entry_id) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'ISSUED', ?, ?)",
                id, invNum, req.invoiceType(), req.partyType(), "[DEMO] " + req.partyName(),
                req.subtotalPaise(), req.taxPaise(), total, Date.valueOf(req.dueDate()), jv.id()
        );
        logDemoAudit(actorId, "DEMO_INVOICE_CREATED", "DEMO_INVOICE", id.toString(), "Created " + invNum);
        return invoices().stream().filter(inv -> inv.id().equals(id)).findFirst().orElseThrow();
    }

    @Transactional
    public ErpDtos.InvoiceView recordInvoicePayment(UUID id, ErpDtos.InvoicePaymentRequest req, UUID actorId) {
        int n = jdbc.update(
                "UPDATE demo_workspace.demo_invoices SET paid_paise = LEAST(total_paise, paid_paise + ?), " +
                "status = CASE WHEN paid_paise + ? >= total_paise THEN 'PAID' ELSE 'PARTIAL' END WHERE id = ?",
                req.amountPaise(), req.amountPaise(), id
        );
        if (n == 0) throw new ResourceNotFoundException("Demo invoice not found");
        logDemoAudit(actorId, "DEMO_INVOICE_PAYMENT", "DEMO_INVOICE", id.toString(), "Paid " + req.amountPaise());
        return invoices().stream().filter(inv -> inv.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ErpDtos.DistributorView> distributors() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_distributors ORDER BY code",
                (rs, i) -> new ErpDtos.DistributorView(
                        UUID.fromString(rs.getString("id")), rs.getString("code"), rs.getString("name"),
                        rs.getString("territory_state"), rs.getString("territory_districts"),
                        rs.getString("contact_email"), rs.getString("phone"),
                        rs.getLong("credit_limit_paise"), rs.getBoolean("active")
                )
        );
    }

    @Transactional
    public ErpDtos.DistributorView createDistributor(ErpDtos.CreateDistributorRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_distributors (id, code, name, territory_state, territory_districts, contact_email, phone, credit_limit_paise, active) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)",
                id, req.code().trim(), name, req.territoryState(), req.territoryDistricts(),
                req.contactEmail(), req.phone(), req.creditLimitPaise()
        );
        logDemoAudit(actorId, "DEMO_DISTRIBUTOR_CREATED", "DEMO_DISTRIBUTOR", id.toString(), "Created " + req.code());
        return distributors().stream().filter(d -> d.id().equals(id)).findFirst().orElseThrow();
    }

    public ErpDtos.DistributorView demoDistributor() {
        return distributors().stream().findFirst().orElseThrow();
    }

    // ==================== ADMIN CRM, DEALERS, BOOKINGS & CUSTOMER SANDBOX ====================

    public AdminBusinessController.DashboardSummaryView adminDashboardSummary() {
        long totalLeads = count("SELECT COUNT(*) FROM demo_workspace.demo_crm_leads");
        long newLeads = count("SELECT COUNT(*) FROM demo_workspace.demo_crm_leads WHERE status = 'NEW'");
        long scheduledTr = count("SELECT COUNT(*) FROM demo_workspace.demo_test_rides WHERE status = 'SCHEDULED'");
        long completedTr = count("SELECT COUNT(*) FROM demo_workspace.demo_test_rides WHERE status = 'COMPLETED'");
        long heldRes = count("SELECT COUNT(*) FROM demo_workspace.demo_reservations WHERE status = 'HELD'");
        long confRes = count("SELECT COUNT(*) FROM demo_workspace.demo_reservations WHERE status = 'CONFIRMED'");
        long activeDealers = count("SELECT COUNT(*) FROM demo_workspace.demo_dealers WHERE active = TRUE");
        long totalDealers = count("SELECT COUNT(*) FROM demo_workspace.demo_dealers");
        return new AdminBusinessController.DashboardSummaryView(
                totalLeads, newLeads, 0L, 0L, 0L, 0L, 0L,
                scheduledTr, completedTr, heldRes, confRes, 0L,
                activeDealers, totalDealers, 0L, 0L, List.of()
        );
    }

    public List<CrmDtos.LeadAdminView> listDemoLeads() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_crm_leads ORDER BY created_at DESC",
                (rs, i) -> new CrmDtos.LeadAdminView(
                        UUID.fromString(rs.getString("id")), rs.getString("source"), rs.getString("topic"),
                        rs.getString("full_name"), rs.getString("email"), rs.getString("phone"),
                        rs.getString("city"), rs.getString("message"), rs.getString("status"),
                        rs.getString("assigned_to_user_id") == null ? null : UUID.fromString(rs.getString("assigned_to_user_id")),
                        rs.getString("interested_vehicle_slug"), rs.getInt("notes_count"),
                        rs.getTimestamp("last_activity_at").toInstant(), rs.getTimestamp("created_at").toInstant()
                )
        );
    }

    public CrmDtos.LeadDetailView getDemoLeadDetail(UUID id) {
        CrmDtos.LeadAdminView lead = listDemoLeads().stream().filter(l -> l.id().equals(id))
                .findFirst().orElseThrow(() -> new ResourceNotFoundException("Demo lead not found"));
        List<CrmDtos.LeadNoteView> notes = jdbc.query(
                "SELECT * FROM demo_workspace.demo_crm_lead_notes WHERE lead_id = ? ORDER BY created_at DESC",
                (rs, i) -> new CrmDtos.LeadNoteView(
                        UUID.fromString(rs.getString("id")), UUID.fromString(rs.getString("lead_id")),
                        rs.getString("author_id") == null ? null : UUID.fromString(rs.getString("author_id")),
                        rs.getString("author_name"), rs.getString("note_type"), rs.getString("content"),
                        rs.getTimestamp("created_at").toInstant()
                ),
                id
        );
        return new CrmDtos.LeadDetailView(lead, notes);
    }

    @Transactional
    public CrmDtos.LeadAdminView updateDemoLeadStatus(UUID id, String status, UUID actorId) {
        int n = jdbc.update("UPDATE demo_workspace.demo_crm_leads SET status = ?, last_activity_at = NOW() WHERE id = ?",
                status.trim().toUpperCase(), id);
        if (n == 0) throw new ResourceNotFoundException("Demo lead not found");
        logDemoAudit(actorId, "DEMO_LEAD_STATUS", "DEMO_CRM_LEAD", id.toString(), "Status=" + status);
        return getDemoLeadDetail(id).lead();
    }

    @Transactional
    public CrmDtos.LeadAdminView assignDemoLead(UUID id, UUID assigneeId, UUID actorId) {
        int n = jdbc.update("UPDATE demo_workspace.demo_crm_leads SET assigned_to_user_id = ?, last_activity_at = NOW() WHERE id = ?",
                assigneeId, id);
        if (n == 0) throw new ResourceNotFoundException("Demo lead not found");
        logDemoAudit(actorId, "DEMO_LEAD_ASSIGNED", "DEMO_CRM_LEAD", id.toString(), "Assigned");
        return getDemoLeadDetail(id).lead();
    }

    @Transactional
    public CrmDtos.LeadNoteView addDemoLeadNote(UUID id, CrmDtos.CreateLeadNoteRequest req, UUID actorId) {
        UUID noteId = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_crm_lead_notes (id, lead_id, author_id, author_name, note_type, content) " +
                "VALUES (?, ?, ?, 'Demo Staff', ?, ?)",
                noteId, id, actorId, req.noteType().trim().toUpperCase(), req.content().trim()
        );
        jdbc.update("UPDATE demo_workspace.demo_crm_leads SET notes_count = notes_count + 1, last_activity_at = NOW() WHERE id = ?", id);
        logDemoAudit(actorId, "DEMO_LEAD_NOTE", "DEMO_CRM_LEAD", id.toString(), "Note added");
        return new CrmDtos.LeadNoteView(noteId, id, actorId, "Demo Staff", req.noteType().trim().toUpperCase(), req.content().trim(), Instant.now());
    }

    public List<TestRideDtos.TestRideView> listDemoTestRides() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_test_rides ORDER BY created_at DESC",
                (rs, i) -> new TestRideDtos.TestRideView(
                        UUID.fromString(rs.getString("id")), rs.getString("pass_code"),
                        rs.getString("vehicle_slug"), rs.getString("vehicle_name"),
                        "Prime", "studio", rs.getString("city"), "DEMO Bhubaneswar Experience Studio",
                        rs.getDate("slot_date").toLocalDate().toString(), rs.getString("slot_time"),
                        rs.getString("full_name"), rs.getString("status"),
                        rs.getTimestamp("created_at").toInstant()
                )
        );
    }

    @Transactional
    public TestRideDtos.TestRideView updateDemoTestRideStatus(UUID id, String status, UUID actorId) {
        int n = jdbc.update("UPDATE demo_workspace.demo_test_rides SET status = ? WHERE id = ?", status.trim().toUpperCase(), id);
        if (n == 0) throw new ResourceNotFoundException("Demo test ride not found");
        logDemoAudit(actorId, "DEMO_TEST_RIDE_STATUS", "DEMO_TEST_RIDE", id.toString(), "Status=" + status);
        return listDemoTestRides().stream().filter(t -> t.id().equals(id)).findFirst().orElseThrow();
    }

    public List<ReservationDtos.ReservationView> listDemoReservations() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_reservations ORDER BY created_at DESC",
                (rs, i) -> new ReservationDtos.ReservationView(
                        UUID.fromString(rs.getString("id")), rs.getString("reservation_code"),
                        rs.getString("vehicle_slug"), rs.getString("vehicle_name"),
                        rs.getString("colorway_slug"), rs.getString("city"), rs.getString("full_name"),
                        rs.getString("status"),
                        rs.getTimestamp("hold_expires_at") == null ? null : rs.getTimestamp("hold_expires_at").toInstant(),
                        rs.getTimestamp("created_at").toInstant()
                )
        );
    }

    @Transactional
    public ReservationDtos.ReservationView updateDemoReservationStatus(UUID id, String status, UUID actorId) {
        int n = jdbc.update("UPDATE demo_workspace.demo_reservations SET status = ? WHERE id = ?", status.trim().toUpperCase(), id);
        if (n == 0) throw new ResourceNotFoundException("Demo reservation not found");
        logDemoAudit(actorId, "DEMO_RESERVATION_STATUS", "DEMO_RESERVATION", id.toString(), "Status=" + status);
        return listDemoReservations().stream().filter(r -> r.id().equals(id)).findFirst().orElseThrow();
    }

    public List<DealerDtos.DealerView> listDemoDealers() {
        return jdbc.query(
                "SELECT * FROM demo_workspace.demo_dealers ORDER BY name",
                (rs, i) -> new DealerDtos.DealerView(
                        UUID.fromString(rs.getString("id")), rs.getString("slug"), rs.getString("name"),
                        rs.getString("city"), rs.getString("address"), rs.getString("phone"),
                        rs.getString("operating_hours"), rs.getBoolean("flagship"), rs.getBoolean("active")
                )
        );
    }

    @Transactional
    public DealerDtos.DealerView createDemoDealer(DealerDtos.CreateDealerRequest req, UUID actorId) {
        UUID id = UUID.randomUUID();
        String name = req.name().startsWith("DEMO") ? req.name().trim() : "DEMO " + req.name().trim();
        jdbc.update(
                "INSERT INTO demo_workspace.demo_dealers (id, slug, name, city, address, phone, operating_hours, flagship, active) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)",
                id, "demo-" + req.slug().trim(), name, req.city().trim(), req.address().trim(),
                req.phone(), req.operatingHours().trim(), req.flagship()
        );
        logDemoAudit(actorId, "DEMO_DEALER_CREATED", "DEMO_DEALER", id.toString(), "Created " + req.slug());
        return listDemoDealers().stream().filter(d -> d.id().equals(id)).findFirst().orElseThrow();
    }

    public AccountDtos.ProfileView demoCustomerProfile(HeroinePrincipal principal) {
        return new AccountDtos.ProfileView(
                principal.userId(), principal.userId(),
                "Demo", "Customer", "Demo Customer (Sandbox)",
                principal.email(), "+91-9000000004", "Bhubaneswar",
                "ACTIVE", true
        );
    }

    public <T> PageResponse<T> pageOf(List<T> items, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int start = Math.min(safePage * safeSize, items.size());
        int end = Math.min(start + safeSize, items.size());
        int totalPages = Math.max(1, (int) Math.ceil((double) items.size() / safeSize));
        return new PageResponse<>(items.subList(start, end), safePage, safeSize, items.size(), totalPages);
    }

    private long count(String sql) {
        Long c = jdbc.queryForObject(sql, Long.class);
        return c != null ? c : 0L;
    }
}
