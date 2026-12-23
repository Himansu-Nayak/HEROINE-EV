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
@RequestMapping("/api/v1/erp/inventory")
public class WarehouseInventoryController {

    private final WarehouseInventoryService inventoryService;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public WarehouseInventoryController(WarehouseInventoryService inventoryService, ErpSecurityService erpSecurityService, DemoWorkspaceService demoWorkspaceService) {
        this.inventoryService = inventoryService;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/warehouses")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.WarehouseView>> listWarehouses(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.warehouses(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inventoryService.listWarehouses());
    }

    @PostMapping("/warehouses")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.WarehouseView>> createWarehouse(
            @Valid @RequestBody ErpDtos.CreateWarehouseRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createWarehouse(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.createWarehouse(req, actorId)));
    }

    @GetMapping("/skus")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.SkuView>> listSkus(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.skus(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inventoryService.listSkus());
    }

    @PostMapping("/skus")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.SkuView>> createSku(
            @Valid @RequestBody ErpDtos.CreateSkuRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.createSku(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.createSku(req, actorId)));
    }

    @GetMapping("/balances")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.StockBalanceView>> listBalances(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.stockBalances(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inventoryService.listBalances());
    }

    @PostMapping("/movements")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.StockBalanceView>> recordMovement(
            @Valid @RequestBody ErpDtos.StockMovementRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(demoWorkspaceService.recordMovement(req, actorId), DemoWorkspaceService.DEMO_BANNER));
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.recordMovement(req, actorId)));
    }

    @PostMapping("/transfers")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<Void> transferStock(@Valid @RequestBody ErpDtos.StockTransferRequest req, Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) {
            UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
            demoWorkspaceService.transferStock(req, actorId);
            return ApiResponse.ok(null, DemoWorkspaceService.DEMO_BANNER);
        }
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        inventoryService.transferStock(req, actorId);
        return ApiResponse.ok(null);
    }

    @GetMapping("/reconcile")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<ErpDtos.InventoryReconciliationReport> reconcile(Authentication auth) {
        if (demoWorkspaceService.isDemo(auth)) return ApiResponse.ok(demoWorkspaceService.inventoryReconcile(), DemoWorkspaceService.DEMO_BANNER);
        return ApiResponse.ok(inventoryService.reconcile());
    }
}
