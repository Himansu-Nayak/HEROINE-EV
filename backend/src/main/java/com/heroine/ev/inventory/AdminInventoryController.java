package com.heroine.ev.inventory;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/inventory")
@Tag(name = "Admin Inventory", description = "RBAC-protected dealer/vehicle inventory with immutable movement audit trail")
public class AdminInventoryController {

    private final InventoryService inventoryService;

    public AdminInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all dealer vehicle inventory slots")
    public ApiResponse<List<InventoryDtos.InventoryView>> listAll() {
        return ApiResponse.ok(inventoryService.listAll());
    }

    @GetMapping("/{id}/movements")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List immutable stock adjustment history for an inventory slot")
    public ApiResponse<List<InventoryDtos.InventoryMovementView>> listMovements(@PathVariable UUID id) {
        return ApiResponse.ok(inventoryService.listMovements(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a new dealer/vehicle/colorway inventory slot")
    public ResponseEntity<ApiResponse<InventoryDtos.InventoryView>> create(
            @Valid @RequestBody InventoryDtos.CreateInventoryRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(inventoryService.create(request, principal.userId()), "Inventory slot created"));
    }

    @PostMapping("/{id}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Atomically adjust available stock with mandatory reason (row-locked, rejects negative)")
    public ApiResponse<InventoryDtos.InventoryView> adjust(
            @PathVariable UUID id,
            @Valid @RequestBody InventoryDtos.AdjustInventoryRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(inventoryService.adjust(id, request, principal.userId()), "Inventory adjusted");
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update inventory slot status")
    public ApiResponse<InventoryDtos.InventoryView> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody InventoryDtos.UpdateInventoryStatusRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(
                inventoryService.updateStatus(id, request.status(), principal.userId()),
                "Inventory status updated"
        );
    }
}
