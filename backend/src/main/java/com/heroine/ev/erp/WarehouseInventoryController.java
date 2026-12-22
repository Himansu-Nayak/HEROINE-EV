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

    public WarehouseInventoryController(WarehouseInventoryService inventoryService, ErpSecurityService erpSecurityService) {
        this.inventoryService = inventoryService;
        this.erpSecurityService = erpSecurityService;
    }

    @GetMapping("/warehouses")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.WarehouseView>> listWarehouses() {
        return ApiResponse.ok(inventoryService.listWarehouses());
    }

    @PostMapping("/warehouses")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.WarehouseView>> createWarehouse(
            @Valid @RequestBody ErpDtos.CreateWarehouseRequest req, Authentication auth) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.createWarehouse(req, actorId)));
    }

    @GetMapping("/skus")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.SkuView>> listSkus() {
        return ApiResponse.ok(inventoryService.listSkus());
    }

    @PostMapping("/skus")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.SkuView>> createSku(
            @Valid @RequestBody ErpDtos.CreateSkuRequest req, Authentication auth) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.createSku(req, actorId)));
    }

    @GetMapping("/balances")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<List<ErpDtos.StockBalanceView>> listBalances() {
        return ApiResponse.ok(inventoryService.listBalances());
    }

    @PostMapping("/movements")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<ErpDtos.StockBalanceView>> recordMovement(
            @Valid @RequestBody ErpDtos.StockMovementRequest req, Authentication auth) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(inventoryService.recordMovement(req, actorId)));
    }

    @PostMapping("/transfers")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<Void> transferStock(@Valid @RequestBody ErpDtos.StockTransferRequest req, Authentication auth) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        inventoryService.transferStock(req, actorId);
        return ApiResponse.ok(null);
    }

    @GetMapping("/reconcile")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<ErpDtos.InventoryReconciliationReport> reconcile() {
        return ApiResponse.ok(inventoryService.reconcile());
    }
}
