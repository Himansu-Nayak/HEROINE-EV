package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class InceptionCostService {

    private static final Set<String> VERIFICATION_STATUSES = Set.of(
            "VERIFIED_EVIDENCE", "OWNER_CONFIRMED", "AWAITING_RECONCILIATION", "DISPUTED"
    );
    private static final Set<String> CAPITAL_TYPES = Set.of(
            "OWNER_CAPITAL", "SHARE_CAPITAL", "LOAN", "ADVANCE", "GRANT"
    );
    private static final Set<String> SCENARIOS = Set.of("BASE", "OPTIMISTIC", "CONSERVATIVE");

    private final JdbcTemplate jdbc;
    private final AccountingService accountingService;
    private final AuditService auditService;

    public InceptionCostService(JdbcTemplate jdbc, AccountingService accountingService, AuditService auditService) {
        this.jdbc = jdbc;
        this.accountingService = accountingService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.CostCentreView> listCostCentres() {
        return jdbc.query(
                "SELECT id, code, name, description FROM project_cost_centres WHERE active = TRUE ORDER BY code ASC",
                (rs, rowNum) -> new ErpDtos.CostCentreView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("code"),
                        rs.getString("name"),
                        rs.getString("description")
                )
        );
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.InceptionExpenseView> listExpenditures() {
        return jdbc.query(
                "SELECT e.id, e.entry_number, e.expense_date, e.vendor_name, e.description, e.category, c.code AS cc_code, " +
                        "e.amount_paise, e.payment_source, e.invoice_ref, e.verification_status, e.journal_entry_id " +
                        "FROM inception_expenditures e JOIN project_cost_centres c ON c.id = e.cost_centre_id ORDER BY e.expense_date DESC, e.created_at DESC",
                (rs, rowNum) -> new ErpDtos.InceptionExpenseView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("entry_number"),
                        rs.getDate("expense_date").toLocalDate(),
                        rs.getString("vendor_name"),
                        rs.getString("description"),
                        rs.getString("category"),
                        rs.getString("cc_code"),
                        rs.getLong("amount_paise"),
                        rs.getString("payment_source"),
                        rs.getString("invoice_ref"),
                        rs.getString("verification_status"),
                        rs.getString("journal_entry_id") != null ? UUID.fromString(rs.getString("journal_entry_id")) : null
                )
        );
    }

    @Transactional
    public ErpDtos.InceptionExpenseView recordExpenditure(ErpDtos.CreateInceptionExpenseRequest req, UUID actorId) {
        String verif = (req.verificationStatus() == null || req.verificationStatus().isBlank())
                ? "AWAITING_RECONCILIATION"
                : req.verificationStatus().trim().toUpperCase(Locale.ROOT);
        if (!VERIFICATION_STATUSES.contains(verif)) {
            throw new BadRequestException("Unsupported verificationStatus: " + verif);
        }
        UUID ccId = resolveCostCentreId(req.costCentreCode());
        UUID id = UUID.randomUUID();
        String entryNo = "INC-" + req.expenseDate().toString().replace("-", "") + "-" + id.toString().substring(0, 6).toUpperCase(Locale.ROOT);

        UUID jeId = null;
        if (req.postToLedger()) {
            String expAcc = (req.expenseAccountCode() == null || req.expenseAccountCode().isBlank())
                    ? "5150" : req.expenseAccountCode().trim();
            ErpDtos.JournalEntryView je = accountingService.postJournal(
                    new ErpDtos.CreateJournalRequest(
                            req.expenseDate(),
                            "INCEPTION_EXPENSE",
                            id.toString(),
                            req.invoiceRef().trim(),
                            "Inception expense: " + req.vendorName().trim() + " - " + req.description().trim(),
                            List.of(
                                    new ErpDtos.JournalLineInput(expAcc, req.amountPaise(), 0, req.costCentreCode().trim(), req.description().trim()),
                                    new ErpDtos.JournalLineInput("1020", 0, req.amountPaise(), req.costCentreCode().trim(), "Paid via " + req.paymentSource().trim())
                            )
                    ),
                    actorId
            );
            jeId = je.id();
        }

        try {
            jdbc.update(
                    "INSERT INTO inception_expenditures (id, entry_number, expense_date, vendor_name, description, category, cost_centre_id, amount_paise, currency, payment_source, invoice_ref, verification_status, journal_entry_id, created_by, approved_by, created_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?)",
                    id, entryNo, Date.valueOf(req.expenseDate()), req.vendorName().trim(), req.description().trim(),
                    req.category().trim().toUpperCase(Locale.ROOT), ccId, req.amountPaise(),
                    req.paymentSource().trim(), req.invoiceRef().trim(), verif, jeId,
                    actorId, "VERIFIED_EVIDENCE".equals(verif) || "OWNER_CONFIRMED".equals(verif) ? actorId : null,
                    Timestamp.from(Instant.now())
            );
        } catch (DuplicateKeyException ex) {
            throw new ConflictException("Duplicate inception expenditure detected for same date, vendor, amount, and invoiceRef");
        }

        auditService.log(actorId, "INCEPTION_EXPENSE_RECORDED", "INCEPTION", entryNo,
                "Recorded " + req.amountPaise() + " paise (" + verif + ")");
        return new ErpDtos.InceptionExpenseView(
                id, entryNo, req.expenseDate(), req.vendorName().trim(), req.description().trim(),
                req.category().trim().toUpperCase(Locale.ROOT), req.costCentreCode().trim(),
                req.amountPaise(), req.paymentSource().trim(), req.invoiceRef().trim(), verif, jeId
        );
    }

    @Transactional
    public void updateVerificationStatus(UUID id, String status, UUID actorId) {
        String norm = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!VERIFICATION_STATUSES.contains(norm)) {
            throw new BadRequestException("Unsupported verificationStatus: " + norm);
        }
        int updated = jdbc.update(
                "UPDATE inception_expenditures SET verification_status = ?, approved_by = ? WHERE id = ?",
                norm, actorId, id
        );
        if (updated == 0) {
            throw new BadRequestException("Inception expenditure not found");
        }
        auditService.log(actorId, "INCEPTION_VERIFICATION_UPDATED", "INCEPTION", id.toString(), "Status=" + norm);
    }

    @Transactional
    public ErpDtos.CapitalEntryView recordCapital(ErpDtos.CreateCapitalRequest req, UUID actorId) {
        String capType = req.capitalType().trim().toUpperCase(Locale.ROOT);
        if (!CAPITAL_TYPES.contains(capType)) {
            throw new BadRequestException("Unsupported capitalType: " + capType);
        }
        UUID id = UUID.randomUUID();
        String entryNo = "CAP-" + req.entryDate().toString().replace("-", "") + "-" + id.toString().substring(0, 6).toUpperCase(Locale.ROOT);
        UUID jeId = null;
        if (req.postToLedger()) {
            String creditAcc = "LOAN".equals(capType) ? "2300" : "3010";
            ErpDtos.JournalEntryView je = accountingService.postJournal(
                    new ErpDtos.CreateJournalRequest(
                            req.entryDate(),
                            "CAPITAL",
                            id.toString(),
                            entryNo,
                            capType + " from " + req.sourceName().trim(),
                            List.of(
                                    new ErpDtos.JournalLineInput("1020", req.amountPaise(), 0, null, "Bank receipt: " + capType),
                                    new ErpDtos.JournalLineInput(creditAcc, 0, req.amountPaise(), null, req.sourceName().trim())
                            )
                    ),
                    actorId
            );
            jeId = je.id();
        }
        jdbc.update(
                "INSERT INTO startup_capital_entries (id, entry_number, entry_date, capital_type, source_name, amount_paise, notes, journal_entry_id, created_by, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id, entryNo, Date.valueOf(req.entryDate()), capType, req.sourceName().trim(),
                req.amountPaise(), req.notes(), jeId, actorId, Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "CAPITAL_ENTRY_RECORDED", "CAPITAL", entryNo, capType + " " + req.amountPaise() + " paise");
        return new ErpDtos.CapitalEntryView(id, entryNo, req.entryDate(), capType, req.sourceName().trim(), req.amountPaise(), req.notes(), jeId);
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.CapitalEntryView> listCapital() {
        return jdbc.query(
                "SELECT id, entry_number, entry_date, capital_type, source_name, amount_paise, notes, journal_entry_id FROM startup_capital_entries ORDER BY entry_date DESC",
                (rs, rowNum) -> new ErpDtos.CapitalEntryView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("entry_number"),
                        rs.getDate("entry_date").toLocalDate(),
                        rs.getString("capital_type"),
                        rs.getString("source_name"),
                        rs.getLong("amount_paise"),
                        rs.getString("notes"),
                        rs.getString("journal_entry_id") != null ? UUID.fromString(rs.getString("journal_entry_id")) : null
                )
        );
    }

    @Transactional
    public ErpDtos.BudgetRowView createBudget(ErpDtos.CreateBudgetRequest req, UUID actorId) {
        String scenario = req.scenario().trim().toUpperCase(Locale.ROOT);
        if (!SCENARIOS.contains(scenario)) {
            throw new BadRequestException("Unsupported scenario: " + scenario);
        }
        UUID ccId = resolveCostCentreId(req.costCentreCode());
        UUID accId = jdbc.queryForObject("SELECT id FROM chart_of_accounts WHERE code = ?", UUID.class, req.accountCode().trim());
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO business_budgets (id, budget_name, period_code, cost_centre_id, account_id, scenario, budget_paise, is_forecast_estimate, notes, created_by, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?)",
                id, req.budgetName().trim(), req.periodCode().trim(), ccId, accId, scenario, req.budgetPaise(), req.notes(), actorId, Timestamp.from(Instant.now())
        );
        return listBudgets().stream().filter(b -> b.id().equals(id)).findFirst().orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.BudgetRowView> listBudgets() {
        return jdbc.query(
                "SELECT b.id, b.budget_name, b.period_code, c.code AS cc_code, a.code AS acc_code, a.name AS acc_name, b.scenario, b.budget_paise, b.is_forecast_estimate, b.notes, " +
                        "COALESCE((SELECT SUM(l.debit_paise - l.credit_paise) FROM journal_lines l JOIN journal_entries j ON j.id = l.journal_entry_id " +
                        "WHERE l.account_id = b.account_id AND j.status IN ('POSTED','REVERSED')), 0) AS actual_paise " +
                        "FROM business_budgets b " +
                        "JOIN project_cost_centres c ON c.id = b.cost_centre_id " +
                        "JOIN chart_of_accounts a ON a.id = b.account_id ORDER BY b.created_at DESC",
                (rs, rowNum) -> {
                    long budget = rs.getLong("budget_paise");
                    long actual = rs.getLong("actual_paise");
                    return new ErpDtos.BudgetRowView(
                            UUID.fromString(rs.getString("id")),
                            rs.getString("budget_name"),
                            rs.getString("period_code"),
                            rs.getString("cc_code"),
                            rs.getString("acc_code"),
                            rs.getString("acc_name"),
                            rs.getString("scenario"),
                            budget, actual, budget - actual,
                            rs.getBoolean("is_forecast_estimate"),
                            rs.getString("notes")
                    );
                }
        );
    }

    @Transactional(readOnly = true)
    public ErpDtos.InceptionSummaryView getSummary() {
        long totalExp = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM inception_expenditures WHERE verification_status <> 'DISPUTED'", Long.class));
        long verifiedExp = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM inception_expenditures WHERE verification_status = 'VERIFIED_EVIDENCE'", Long.class));
        long ownerExp = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM inception_expenditures WHERE verification_status = 'OWNER_CONFIRMED'", Long.class));
        long awaitingExp = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM inception_expenditures WHERE verification_status = 'AWAITING_RECONCILIATION'", Long.class));
        long capInjected = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM startup_capital_entries WHERE capital_type IN ('OWNER_CAPITAL','SHARE_CAPITAL','GRANT')", Long.class));
        long loans = zeroIfNull(jdbc.queryForObject("SELECT COALESCE(SUM(amount_paise), 0) FROM startup_capital_entries WHERE capital_type = 'LOAN'", Long.class));

        ErpDtos.ProfitLossReport pl = accountingService.getProfitAndLoss(null, null);
        ErpDtos.CashFlowReport cf = accountingService.getCashFlow();
        return new ErpDtos.InceptionSummaryView(
                totalExp, verifiedExp, ownerExp, awaitingExp,
                capInjected, loans, pl.netProfitPaise(), cf.closingCashAndBankPaise()
        );
    }

    private UUID resolveCostCentreId(String code) {
        List<UUID> ids = jdbc.query(
                "SELECT id FROM project_cost_centres WHERE code = ? AND active = TRUE",
                (rs, rowNum) -> UUID.fromString(rs.getString("id")),
                code.trim().toUpperCase(Locale.ROOT)
        );
        if (ids.isEmpty()) {
            throw new BadRequestException("Active cost centre not found: " + code);
        }
        return ids.get(0);
    }

    private static long zeroIfNull(Long val) {
        return val == null ? 0L : val;
    }
}
