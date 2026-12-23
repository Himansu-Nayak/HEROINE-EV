package com.heroine.ev.erp;

import com.heroine.ev.common.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/erp/inception")
public class InceptionCostController {

    private final InceptionCostService inceptionCostService;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public InceptionCostController(InceptionCostService inceptionCostService, ErpSecurityService erpSecurityService, DemoWorkspaceService demoWorkspaceService) {
        this.inceptionCostService = inceptionCostService;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/cost-centres")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('INCEPTION_COST_READ')")
    public ApiResponse<List<ErpDtos.CostCentreView>> listCostCentres(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.costCentres(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inceptionCostService.listCostCentres());
    }

    @GetMapping("/expenditures")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('INCEPTION_COST_READ')")
    public ApiResponse<List<ErpDtos.InceptionExpenseView>> listExpenditures(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.inceptionExpenses(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inceptionCostService.listExpenditures());
    }

    @PostMapping("/expenditures")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('INCEPTION_COST_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.InceptionExpenseView>> recordExpenditure(
            @Valid @RequestBody ErpDtos.CreateInceptionExpenseRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.recordExpenditure(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inceptionCostService.recordExpenditure(req, actorId)));
    }

    @PatchMapping("/expenditures/{id}/verify")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('INCEPTION_COST_WRITE')")
    public ApiResponse<Void> verifyExpenditure(@PathVariable UUID id, @RequestParam String status, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(null, DemoWorkspaceService.DEMO_BANNER);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        inceptionCostService.updateVerificationStatus(id, status, actorId);
        return ApiResponse.ok(null);
    }

    @GetMapping("/capital")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('INCEPTION_COST_READ')")
    public ApiResponse<List<ErpDtos.CapitalEntryView>> listCapital(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.capitalEntries(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inceptionCostService.listCapital());
    }

    @PostMapping("/capital")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('INCEPTION_COST_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.CapitalEntryView>> recordCapital(
            @Valid @RequestBody ErpDtos.CreateCapitalRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.recordCapital(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inceptionCostService.recordCapital(req, actorId)));
    }

    @GetMapping("/budgets")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('INCEPTION_COST_READ')")
    public ApiResponse<List<ErpDtos.BudgetRowView>> listBudgets(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.budgets(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inceptionCostService.listBudgets());
    }

    @PostMapping("/budgets")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('INCEPTION_COST_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.BudgetRowView>> createBudget(
            @Valid @RequestBody ErpDtos.CreateBudgetRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createBudget(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inceptionCostService.createBudget(req, actorId)));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('INCEPTION_COST_READ')")
    public ApiResponse<ErpDtos.InceptionSummaryView> summary(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.inceptionSummary(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inceptionCostService.getSummary());
    }
}
