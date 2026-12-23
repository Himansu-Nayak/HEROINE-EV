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
@RequestMapping("/api/v1/erp")
public class ProcurementSalesController {

    private final ProcurementSalesService opsService;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public ProcurementSalesController(ProcurementSalesService opsService, ErpSecurityService erpSecurityService, DemoWorkspaceService demoWorkspaceService) {
        this.opsService = opsService;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER')")
    public ApiResponse<ErpDtos.ErpOverviewResponse> overview(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.overview(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(opsService.getExecutiveOverview());
    }

    @GetMapping("/operations/suppliers")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER') or hasAuthority('PURCHASE_CREATE')")
    public ApiResponse<List<ErpDtos.SupplierView>> listSuppliers(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.suppliers(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(opsService.listSuppliers());
    }

    @PostMapping("/operations/suppliers")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('PURCHASE_CREATE')")
    public ResponseEntity<ApiResponse<ErpDtos.SupplierView>> createSupplier(
            @Valid @RequestBody ErpDtos.CreateSupplierRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createSupplier(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(opsService.createSupplier(req, actorId)));
    }

    @GetMapping("/operations/purchase-orders")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT','INVENTORY_MANAGER') or hasAuthority('PURCHASE_CREATE')")
    public ApiResponse<List<ErpDtos.PurchaseOrderView>> listPurchaseOrders(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.purchaseOrders(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(opsService.listPurchaseOrders());
    }

    @PostMapping("/operations/purchase-orders")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('PURCHASE_CREATE')")
    public ResponseEntity<ApiResponse<ErpDtos.PurchaseOrderView>> createPurchaseOrder(
            @Valid @RequestBody ErpDtos.CreatePurchaseOrderRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createPurchaseOrder(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(opsService.createPurchaseOrder(req, actorId)));
    }

    @PostMapping("/operations/purchase-orders/{id}/approve")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') and hasAuthority('PURCHASE_APPROVE')")
    public ApiResponse<ErpDtos.PurchaseOrderView> approvePurchaseOrder(@PathVariable UUID id, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ApiResponse.ok(demoWorkspaceService.updatePoStatus(id, "APPROVED", actorId), DemoWorkspaceService.DEMO_BANNER);
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(opsService.approvePurchaseOrder(id, actorId));
    }

    @PostMapping("/operations/purchase-orders/{id}/receive")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<ErpDtos.PurchaseOrderView> receivePurchaseOrder(@PathVariable UUID id, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ApiResponse.ok(demoWorkspaceService.updatePoStatus(id, "RECEIVED", actorId), DemoWorkspaceService.DEMO_BANNER);
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(opsService.receivePurchaseOrder(id, actorId));
    }

    @GetMapping("/operations/invoices")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','FINANCE_ACCOUNTANT') or hasAuthority('ACCOUNTING_READ')")
    public ApiResponse<List<ErpDtos.InvoiceView>> listInvoices(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.invoices(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(opsService.listInvoices());
    }

    @PostMapping("/operations/invoices")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ResponseEntity<ApiResponse<ErpDtos.InvoiceView>> createInvoice(
            @Valid @RequestBody ErpDtos.CreateInvoiceRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createInvoice(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(opsService.createInvoice(req, actorId)));
    }

    @PostMapping("/operations/invoices/{id}/payments")
    @PreAuthorize("hasAnyRole('OWNER','FINANCE_ACCOUNTANT') and hasAuthority('ACCOUNTING_JOURNAL_POST')")
    public ApiResponse<ErpDtos.InvoiceView> recordPayment(
            @PathVariable UUID id, @Valid @RequestBody ErpDtos.InvoicePaymentRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ApiResponse.ok(demoWorkspaceService.recordInvoicePayment(id, req, actorId), DemoWorkspaceService.DEMO_BANNER);
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ApiResponse.ok(opsService.recordInvoicePayment(id, req, actorId));
    }

    @GetMapping("/operations/distributors")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN') and hasAuthority('DISTRIBUTOR_MANAGE')")
    public ApiResponse<List<ErpDtos.DistributorView>> listDistributors(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.distributors(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(opsService.listDistributors());
    }

    @PostMapping("/operations/distributors")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN') and hasAuthority('DISTRIBUTOR_MANAGE')")
    public ResponseEntity<ApiResponse<ErpDtos.DistributorView>> createDistributor(
            @Valid @RequestBody ErpDtos.CreateDistributorRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createDistributor(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(opsService.createDistributor(req, actorId)));
    }

    @GetMapping("/distributor/me")
    @PreAuthorize("hasAnyRole('DISTRIBUTOR','OWNER','ADMIN')")
    public ApiResponse<ErpDtos.DistributorView> getMyDistributorTerritory(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.demoDistributor(), DemoWorkspaceService.DEMO_BANNER);
        UUID userId = erpSecurityService.requirePrincipal(auth).userId();
        UUID distId = erpSecurityService.getDistributorIdForUser(userId);
        return ApiResponse.ok(opsService.getDistributorById(distId));
    }
}
