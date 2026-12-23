package com.heroine.ev.erp;

import com.heroine.ev.common.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/erp/accounting")
public class AccountingController {

    private final AccountingService accountingService;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public AccountingController(AccountingService accountingService, ErpSecurityService erpSecurityService, DemoWorkspaceService demoWorkspaceService) {
        this.accountingService = accountingService;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/accounts")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<List<ErpDtos.AccountView>> listAccounts(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.accounts(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.listAccounts());
    }

    @PostMapping("/accounts")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ResponseEntity<ApiResponse<ErpDtos.AccountView>> createAccount(
            @Valid @RequestBody ErpDtos.CreateAccountRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createAccount(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(accountingService.createAccount(req, actorId)));
    }

    @GetMapping("/journals")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<List<ErpDtos.JournalEntryView>> listJournals(@RequestParam(defaultValue = "50") int limit, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.journals(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.listJournals(limit));
    }

    @PostMapping("/journals")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ResponseEntity<ApiResponse<ErpDtos.JournalEntryView>> postJournal(
            @Valid @RequestBody ErpDtos.CreateJournalRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.postJournal(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(accountingService.postJournal(req, actorId)));
    }

    @PostMapping("/journals/{id}/reverse")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ApiResponse<ErpDtos.JournalEntryView> reverseJournal(
            @PathVariable UUID id, @RequestParam(required = false) String reason, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            return ApiResponse.ok(demoWorkspaceService.journals().getFirst(), DemoWorkspaceService.DEMO_BANNER);
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(accountingService.reverseJournal(id, reason, actorId));
    }

    @PostMapping("/periods/{periodCode}/close")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ApiResponse<Void> closePeriod(@PathVariable String periodCode, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(null, DemoWorkspaceService.DEMO_BANNER);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        accountingService.closePeriod(periodCode, actorId);
        return ApiResponse.ok(null);
    }

    @PostMapping("/periods/{periodCode}/reopen")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Void> reopenPeriod(@PathVariable String periodCode, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(null, DemoWorkspaceService.DEMO_BANNER);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        accountingService.reopenPeriod(periodCode, actorId);
        return ApiResponse.ok(null);
    }

    @GetMapping("/trial-balance")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<ErpDtos.TrialBalanceReport> trialBalance(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.trialBalance(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.getTrialBalance(fromDate, toDate));
    }

    @GetMapping("/profit-loss")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<ErpDtos.ProfitLossReport> profitLoss(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.profitLoss(fromDate, toDate), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.getProfitAndLoss(fromDate, toDate));
    }

    @GetMapping("/balance-sheet")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<ErpDtos.BalanceSheetReport> balanceSheet(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.balanceSheet(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.getBalanceSheet());
    }

    @GetMapping("/cash-flow")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<ErpDtos.CashFlowReport> cashFlow(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.cashFlow(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.getCashFlow());
    }

    @GetMapping("/reconcile")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<ErpDtos.AccountingReconciliationReport> reconcile(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.accountingReconcile(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(accountingService.reconcile());
    }
}
