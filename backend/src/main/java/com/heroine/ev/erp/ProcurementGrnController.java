package com.heroine.ev.erp;

import com.heroine.ev.common.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/erp/procurement")
public class ProcurementGrnController {

    private final ProcurementGrnService grnService;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public ProcurementGrnController(
            ProcurementGrnService grnService,
            ErpSecurityService erpSecurityService,
            DemoWorkspaceService demoWorkspaceService
    ) {
        this.grnService = grnService;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    private void rejectDemo(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            throw new AccessDeniedException("Demo accounts cannot access or mutate production procurement endpoints");
        }
    }

    @GetMapping("/purchase-orders/{poId}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER') or hasAuthority('PURCHASE_CREATE')")
    public ApiResponse<ProcurementGrnDtos.PurchaseOrderDetailView> getPurchaseOrderDetail(@PathVariable UUID poId, Authentication auth) {
        rejectDemo(auth);
        return ApiResponse.ok(grnService.getPurchaseOrderDetail(poId));
    }

    @GetMapping("/grns")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ProcurementGrnDtos.GrnView>> listGrns(Authentication auth) {
        rejectDemo(auth);
        return ApiResponse.ok(grnService.listGrns());
    }

    @GetMapping("/grns/{grnId}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<ProcurementGrnDtos.GrnView> getGrn(@PathVariable UUID grnId, Authentication auth) {
        rejectDemo(auth);
        return ApiResponse.ok(grnService.getGrn(grnId));
    }

    @PostMapping("/purchase-orders/{poId}/grns")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ProcurementGrnDtos.GrnView>> createGrn(
            @PathVariable UUID poId,
            @Valid @RequestBody ProcurementGrnDtos.CreateGrnRequest req,
            Authentication auth
    ) {
        rejectDemo(auth);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(grnService.createGrn(poId, req, actorId)));
    }

    @PostMapping("/grns/{grnId}/qc")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<ProcurementGrnDtos.GrnView> inspectGrnItem(
            @PathVariable UUID grnId,
            @Valid @RequestBody ProcurementGrnDtos.SubmitQcInspectionRequest req,
            Authentication auth
    ) {
        rejectDemo(auth);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(grnService.inspectGrnItem(grnId, req, actorId));
    }

    @GetMapping("/supplier-invoices")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<List<ProcurementGrnDtos.SupplierInvoiceView>> listSupplierInvoices(Authentication auth) {
        rejectDemo(auth);
        return ApiResponse.ok(grnService.listSupplierInvoices());
    }

    @PostMapping("/supplier-invoices")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') and (hasAuthority('PURCHASE_APPROVE') or hasAuthority('ACCOUNTING_JOURNAL_CREATE'))")
    public ResponseEntity<ApiResponse<ProcurementGrnDtos.SupplierInvoiceView>> registerSupplierInvoice(
            @Valid @RequestBody ProcurementGrnDtos.RegisterSupplierInvoiceRequest req,
            Authentication auth
    ) {
        rejectDemo(auth);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(grnService.registerSupplierInvoice(req, actorId)));
    }

    @PostMapping("/supplier-invoices/{invoiceId}/approve-post")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') and hasAuthority('PURCHASE_APPROVE')")
    public ApiResponse<ProcurementGrnDtos.SupplierInvoiceView> approveAndPostSupplierInvoice(
            @PathVariable UUID invoiceId,
            Authentication auth
    ) {
        rejectDemo(auth);
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(grnService.approveAndPostSupplierInvoice(invoiceId, actorId));
    }

    @GetMapping("/reconciliation")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER')")
    public ApiResponse<ProcurementGrnDtos.ProcurementReconciliationView> getReconciliation(Authentication auth) {
        rejectDemo(auth);
        return ApiResponse.ok(grnService.getReconciliation());
    }
}
