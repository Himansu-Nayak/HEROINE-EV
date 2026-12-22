package com.heroine.ev.erp;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class AccountingService {

    private static final Set<String> ACCOUNT_TYPES = Set.of("ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE");
    private static final Set<String> NORMAL_BALANCES = Set.of("DEBIT", "CREDIT");

    private final JdbcTemplate jdbc;
    private final AuditService auditService;

    public AccountingService(JdbcTemplate jdbc, AuditService auditService) {
        this.jdbc = jdbc;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.AccountView> listAccounts() {
        return jdbc.query(
                "SELECT id, code, name, account_type, sub_type, normal_balance, is_system, active FROM chart_of_accounts ORDER BY code ASC",
                (rs, rowNum) -> new ErpDtos.AccountView(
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
        String code = req.code().trim();
        String type = req.accountType().trim().toUpperCase(Locale.ROOT);
        String normal = req.normalBalance().trim().toUpperCase(Locale.ROOT);
        if (!ACCOUNT_TYPES.contains(type)) {
            throw new BadRequestException("Unsupported accountType: " + type);
        }
        if (!NORMAL_BALANCES.contains(normal)) {
            throw new BadRequestException("Unsupported normalBalance: " + normal);
        }
        Integer existing = jdbc.queryForObject("SELECT COUNT(*) FROM chart_of_accounts WHERE code = ?", Integer.class, code);
        if (existing != null && existing > 0) {
            throw new ConflictException("Account code already exists: " + code);
        }
        UUID id = UUID.randomUUID();
        jdbc.update(
                "INSERT INTO chart_of_accounts (id, code, name, account_type, sub_type, normal_balance, is_system, active, created_at) VALUES (?, ?, ?, ?, ?, ?, FALSE, TRUE, ?)",
                id, code, req.name().trim(), type, req.subType().trim().toUpperCase(Locale.ROOT), normal, Timestamp.from(Instant.now())
        );
        auditService.log(actorId, "ACCOUNT_CREATED", "ACCOUNT", code, "Created COA account " + req.name());
        return new ErpDtos.AccountView(id, code, req.name().trim(), type, req.subType().trim().toUpperCase(Locale.ROOT), normal, false, true);
    }

    @Transactional
    public ErpDtos.JournalEntryView postJournal(ErpDtos.CreateJournalRequest req, UUID actorId) {
        if (req.lines() == null || req.lines().size() < 2) {
            throw new BadRequestException("Double-entry journal requires at least 2 lines");
        }
        long totalDebit = 0;
        long totalCredit = 0;
        for (ErpDtos.JournalLineInput line : req.lines()) {
            if (line.debitPaise() < 0 || line.creditPaise() < 0) {
                throw new BadRequestException("Journal amounts must be non-negative");
            }
            if ((line.debitPaise() == 0 && line.creditPaise() == 0) || (line.debitPaise() > 0 && line.creditPaise() > 0)) {
                throw new BadRequestException("Each journal line must have either debitPaise > 0 OR creditPaise > 0");
            }
            totalDebit = Math.addExact(totalDebit, line.debitPaise());
            totalCredit = Math.addExact(totalCredit, line.creditPaise());
        }
        if (totalDebit == 0 || totalDebit != totalCredit) {
            throw new BadRequestException("Unbalanced journal entry: Total Debit (" + totalDebit + ") must equal Total Credit (" + totalCredit + ")");
        }

        UUID periodId = resolveOpenPeriodId(req.postingDate());
        UUID jeId = UUID.randomUUID();
        String jeNumber = "JE-" + req.postingDate().toString().replace("-", "") + "-" + jeId.toString().substring(0, 6).toUpperCase(Locale.ROOT);
        Timestamp now = Timestamp.from(Instant.now());

        jdbc.update(
                "INSERT INTO journal_entries (id, journal_number, posting_date, period_id, source_type, source_id, reference, description, status, created_by, approved_by, posted_at, created_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'POSTED', ?, ?, ?, ?)",
                jeId, jeNumber, Date.valueOf(req.postingDate()), periodId,
                req.sourceType().trim().toUpperCase(Locale.ROOT), req.sourceId(), req.reference(),
                req.description().trim(), actorId, actorId, now, now
        );

        for (ErpDtos.JournalLineInput line : req.lines()) {
            UUID accountId = resolveActiveAccountId(line.accountCode());
            jdbc.update(
                    "INSERT INTO journal_lines (id, journal_entry_id, account_id, debit_paise, credit_paise, cost_centre_code, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    UUID.randomUUID(), jeId, accountId, line.debitPaise(), line.creditPaise(), line.costCentreCode(), line.description()
            );
        }

        auditService.log(actorId, "JOURNAL_POSTED", "JOURNAL", jeNumber, "Posted balanced journal totalPaise=" + totalDebit);
        return getJournal(jeId);
    }

    @Transactional
    public ErpDtos.JournalEntryView reverseJournal(UUID journalId, String reason, UUID actorId) {
        ErpDtos.JournalEntryView original = getJournal(journalId);
        if (!"POSTED".equals(original.status())) {
            throw new ConflictException("Only POSTED journals can be reversed");
        }
        resolveOpenPeriodId(original.postingDate());

        List<ErpDtos.JournalLineInput> revLines = original.lines().stream()
                .map(l -> new ErpDtos.JournalLineInput(
                        l.accountCode(), l.creditPaise(), l.debitPaise(), l.costCentreCode(),
                        "Reversal of " + original.journalNumber() + ": " + (reason == null ? "" : reason.trim())))
                .toList();

        ErpDtos.JournalEntryView reversal = postJournal(
                new ErpDtos.CreateJournalRequest(
                        LocalDate.now(),
                        "REVERSAL",
                        original.id().toString(),
                        "REV-" + original.journalNumber(),
                        "Reversal of " + original.journalNumber() + (reason != null && !reason.isBlank() ? " (" + reason.trim() + ")" : ""),
                        revLines
                ),
                actorId
        );

        jdbc.update("UPDATE journal_entries SET status = 'REVERSED', reversed_journal_id = ? WHERE id = ?", reversal.id(), journalId);
        auditService.log(actorId, "JOURNAL_REVERSED", "JOURNAL", original.journalNumber(), "Reversed by " + reversal.journalNumber());
        return reversal;
    }

    @Transactional
    public void closePeriod(String periodCode, UUID actorId) {
        int updated = jdbc.update(
                "UPDATE financial_periods SET status = 'CLOSED', closed_by = ?, closed_at = ? WHERE period_code = ? AND status = 'OPEN'",
                actorId, Timestamp.from(Instant.now()), periodCode.trim()
        );
        if (updated == 0) {
            throw new ConflictException("Financial period not found or already closed: " + periodCode);
        }
        auditService.log(actorId, "PERIOD_CLOSED", "PERIOD", periodCode, "Financial period closed");
    }

    @Transactional
    public void reopenPeriod(String periodCode, UUID actorId) {
        int updated = jdbc.update(
                "UPDATE financial_periods SET status = 'OPEN', closed_by = NULL, closed_at = NULL WHERE period_code = ? AND status = 'CLOSED'",
                periodCode.trim()
        );
        if (updated == 0) {
            throw new ConflictException("Financial period not found or already open: " + periodCode);
        }
        auditService.log(actorId, "PERIOD_REOPENED", "PERIOD", periodCode, "Financial period reopened by owner");
    }

    @Transactional(readOnly = true)
    public List<ErpDtos.JournalEntryView> listJournals(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        List<UUID> ids = jdbc.query(
                "SELECT id FROM journal_entries ORDER BY posting_date DESC, created_at DESC LIMIT ?",
                (rs, rowNum) -> UUID.fromString(rs.getString("id")),
                safeLimit
        );
        return ids.stream().map(this::getJournal).toList();
    }

    @Transactional(readOnly = true)
    public ErpDtos.JournalEntryView getJournal(UUID id) {
        List<ErpDtos.JournalEntryView> rows = jdbc.query(
                "SELECT j.id, j.journal_number, j.posting_date, p.period_code, j.source_type, j.reference, j.description, j.status, j.reversed_journal_id " +
                        "FROM journal_entries j JOIN financial_periods p ON p.id = j.period_id WHERE j.id = ?",
                (rs, rowNum) -> new ErpDtos.JournalEntryView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("journal_number"),
                        rs.getDate("posting_date").toLocalDate(),
                        rs.getString("period_code"),
                        rs.getString("source_type"),
                        rs.getString("reference"),
                        rs.getString("description"),
                        rs.getString("status"),
                        rs.getString("reversed_journal_id") != null ? UUID.fromString(rs.getString("reversed_journal_id")) : null,
                        List.of()
                ),
                id
        );
        if (rows.isEmpty()) {
            throw new ResourceNotFoundException("Journal entry not found");
        }
        ErpDtos.JournalEntryView header = rows.get(0);
        List<ErpDtos.JournalLineView> lines = jdbc.query(
                "SELECT l.id, a.code, a.name, a.account_type, l.debit_paise, l.credit_paise, l.cost_centre_code, l.description " +
                        "FROM journal_lines l JOIN chart_of_accounts a ON a.id = l.account_id WHERE l.journal_entry_id = ?",
                (rs, rowNum) -> new ErpDtos.JournalLineView(
                        UUID.fromString(rs.getString("id")),
                        rs.getString("code"),
                        rs.getString("name"),
                        rs.getString("account_type"),
                        rs.getLong("debit_paise"),
                        rs.getLong("credit_paise"),
                        rs.getString("cost_centre_code"),
                        rs.getString("description")
                ),
                id
        );
        return new ErpDtos.JournalEntryView(
                header.id(), header.journalNumber(), header.postingDate(), header.periodCode(),
                header.sourceType(), header.reference(), header.description(), header.status(),
                header.reversedJournalId(), lines
        );
    }

    @Transactional(readOnly = true)
    public ErpDtos.TrialBalanceReport getTrialBalance(LocalDate fromDate, LocalDate toDate) {
        StringBuilder sql = new StringBuilder(
                "SELECT a.code, a.name, a.account_type, a.normal_balance, " +
                        "COALESCE(SUM(l.debit_paise), 0) AS debits, COALESCE(SUM(l.credit_paise), 0) AS credits " +
                        "FROM chart_of_accounts a " +
                        "LEFT JOIN journal_lines l ON l.account_id = a.id " +
                        "LEFT JOIN journal_entries j ON j.id = l.journal_entry_id AND j.status IN ('POSTED','REVERSED') "
        );
        List<Object> params = new ArrayList<>();
        if (fromDate != null) {
            sql.append("AND j.posting_date >= ? ");
            params.add(Date.valueOf(fromDate));
        }
        if (toDate != null) {
            sql.append("AND j.posting_date <= ? ");
            params.add(Date.valueOf(toDate));
        }
        sql.append("GROUP BY a.code, a.name, a.account_type, a.normal_balance ORDER BY a.code ASC");

        List<ErpDtos.TrialBalanceRow> rows = jdbc.query(sql.toString(), (rs, rowNum) -> {
            long debits = rs.getLong("debits");
            long credits = rs.getLong("credits");
            String normal = rs.getString("normal_balance");
            long net = "DEBIT".equals(normal) ? (debits - credits) : (credits - debits);
            return new ErpDtos.TrialBalanceRow(rs.getString("code"), rs.getString("name"), rs.getString("account_type"), debits, credits, net);
        }, params.toArray());

        long sumDr = rows.stream().mapToLong(ErpDtos.TrialBalanceRow::totalDebitPaise).sum();
        long sumCr = rows.stream().mapToLong(ErpDtos.TrialBalanceRow::totalCreditPaise).sum();
        return new ErpDtos.TrialBalanceReport(sumDr, sumCr, sumDr == sumCr, rows);
    }

    @Transactional(readOnly = true)
    public ErpDtos.ProfitLossReport getProfitAndLoss(LocalDate fromDate, LocalDate toDate) {
        ErpDtos.TrialBalanceReport tb = getTrialBalance(fromDate, toDate);
        List<ErpDtos.TrialBalanceRow> income = tb.rows().stream().filter(r -> "INCOME".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> expense = tb.rows().stream().filter(r -> "EXPENSE".equals(r.accountType())).toList();

        long revenue = income.stream().mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        long cogs = expense.stream().filter(r -> "5010".equals(r.accountCode())).mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        long opEx = expense.stream().filter(r -> !"5010".equals(r.accountCode())).mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        long gross = revenue - cogs;
        long net = gross - opEx;
        return new ErpDtos.ProfitLossReport(fromDate, toDate, revenue, cogs, gross, opEx, net, income, expense);
    }

    @Transactional(readOnly = true)
    public ErpDtos.BalanceSheetReport getBalanceSheet() {
        ErpDtos.TrialBalanceReport tb = getTrialBalance(null, null);
        ErpDtos.ProfitLossReport pl = getProfitAndLoss(null, null);
        List<ErpDtos.TrialBalanceRow> assets = tb.rows().stream().filter(r -> "ASSET".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> liabilities = tb.rows().stream().filter(r -> "LIABILITY".equals(r.accountType())).toList();
        List<ErpDtos.TrialBalanceRow> equity = tb.rows().stream().filter(r -> "EQUITY".equals(r.accountType())).toList();

        long totalAssets = assets.stream().mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        long totalLiab = liabilities.stream().mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        long totalEq = equity.stream().mapToLong(ErpDtos.TrialBalanceRow::netBalancePaise).sum();
        boolean balanced = totalAssets == (totalLiab + totalEq + pl.netProfitPaise());
        return new ErpDtos.BalanceSheetReport(totalAssets, totalLiab, totalEq, pl.netProfitPaise(), balanced, assets, liabilities, equity);
    }

    @Transactional(readOnly = true)
    public ErpDtos.CashFlowReport getCashFlow() {
        Long operating = jdbc.queryForObject(
                "SELECT COALESCE(SUM(l.debit_paise - l.credit_paise), 0) FROM journal_lines l " +
                        "JOIN chart_of_accounts a ON a.id = l.account_id " +
                        "JOIN journal_entries j ON j.id = l.journal_entry_id " +
                        "WHERE a.code IN ('1010','1020') AND j.status IN ('POSTED','REVERSED') AND j.source_type NOT IN ('CAPITAL','FIXED_ASSET')",
                Long.class
        );
        Long investing = jdbc.queryForObject(
                "SELECT COALESCE(SUM(l.debit_paise - l.credit_paise), 0) FROM journal_lines l " +
                        "JOIN chart_of_accounts a ON a.id = l.account_id " +
                        "JOIN journal_entries j ON j.id = l.journal_entry_id " +
                        "WHERE a.code IN ('1010','1020') AND j.status IN ('POSTED','REVERSED') AND j.source_type = 'FIXED_ASSET'",
                Long.class
        );
        Long financing = jdbc.queryForObject(
                "SELECT COALESCE(SUM(l.debit_paise - l.credit_paise), 0) FROM journal_lines l " +
                        "JOIN chart_of_accounts a ON a.id = l.account_id " +
                        "JOIN journal_entries j ON j.id = l.journal_entry_id " +
                        "WHERE a.code IN ('1010','1020') AND j.status IN ('POSTED','REVERSED') AND j.source_type = 'CAPITAL'",
                Long.class
        );
        long op = operating == null ? 0 : operating;
        long inv = investing == null ? 0 : investing;
        long fin = financing == null ? 0 : financing;
        long net = op + inv + fin;
        return new ErpDtos.CashFlowReport(op, inv, fin, net, net);
    }

    @Transactional(readOnly = true)
    public ErpDtos.AccountingReconciliationReport reconcile() {
        List<ErpDtos.ReconciliationCheck> checks = new ArrayList<>();

        Integer unbalancedJournals = jdbc.queryForObject(
                "SELECT COUNT(*) FROM (SELECT journal_entry_id FROM journal_lines GROUP BY journal_entry_id HAVING SUM(debit_paise) <> SUM(credit_paise)) t",
                Integer.class
        );
        checks.add(new ErpDtos.ReconciliationCheck("Every journal entry balances (Total Debit = Total Credit)",
                unbalancedJournals != null && unbalancedJournals == 0,
                "Unbalanced journal count: " + unbalancedJournals));

        ErpDtos.TrialBalanceReport tb = getTrialBalance(null, null);
        checks.add(new ErpDtos.ReconciliationCheck("Trial balance debits equal credits",
                tb.balanced(),
                "Debits=" + tb.totalDebitsPaise() + ", Credits=" + tb.totalCreditsPaise()));

        ErpDtos.BalanceSheetReport bs = getBalanceSheet();
        checks.add(new ErpDtos.ReconciliationCheck("Balance sheet equation balances (Assets = Liabilities + Equity + Net Profit)",
                bs.balanced(),
                "Assets=" + bs.totalAssetsPaise() + ", L+E+NP=" + (bs.totalLiabilitiesPaise() + bs.totalEquityPaise() + bs.currentPeriodNetProfitPaise())));

        boolean allPassed = checks.stream().allMatch(ErpDtos.ReconciliationCheck::passed);
        return new ErpDtos.AccountingReconciliationReport(allPassed, checks);
    }

    private UUID resolveOpenPeriodId(LocalDate postingDate) {
        List<UUID> periods = jdbc.query(
                "SELECT id FROM financial_periods WHERE status = 'OPEN' AND start_date <= ? AND end_date >= ? ORDER BY start_date DESC LIMIT 1",
                (rs, rowNum) -> UUID.fromString(rs.getString("id")),
                Date.valueOf(postingDate), Date.valueOf(postingDate)
        );
        if (periods.isEmpty()) {
            throw new BadRequestException("No OPEN financial period covers posting date " + postingDate);
        }
        return periods.get(0);
    }

    private UUID resolveActiveAccountId(String code) {
        List<UUID> ids = jdbc.query(
                "SELECT id FROM chart_of_accounts WHERE code = ? AND active = TRUE",
                (rs, rowNum) -> UUID.fromString(rs.getString("id")),
                code.trim()
        );
        if (ids.isEmpty()) {
            throw new BadRequestException("Active Chart of Accounts code not found: " + code);
        }
        return ids.get(0);
    }
}
