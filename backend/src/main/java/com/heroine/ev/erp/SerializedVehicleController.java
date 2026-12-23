package com.heroine.ev.erp;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.response.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/erp/inventory/vehicles")
public class SerializedVehicleController {

    private final SerializedVehicleService service;
    private final ErpSecurityService erpSecurityService;
    private final DemoWorkspaceService demoWorkspaceService;

    public SerializedVehicleController(
            SerializedVehicleService service,
            ErpSecurityService erpSecurityService,
            DemoWorkspaceService demoWorkspaceService
    ) {
        this.service = service;
        this.erpSecurityService = erpSecurityService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<PageResponse<SerializedVehicleDtos.VehicleUnitView>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String warehouseCode,
            @RequestParam(required = false) String model,
            @RequestParam(required = false) String inventoryStatus,
            @RequestParam(required = false) String qualityStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth
    ) {
        boolean demo = demoWorkspaceService.isDemo(auth);
        PageResponse<SerializedVehicleDtos.VehicleUnitView> res = service.listVehicles(
                q, warehouseCode, model, inventoryStatus, qualityStatus, page, size, demo);
        return demo ? ApiResponse.ok(res, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(res);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitDetailView> getDetail(
            @PathVariable UUID id,
            Authentication auth
    ) {
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitDetailView res = service.getDetail(id, demo);
        return demo ? ApiResponse.ok(res, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(res);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ResponseEntity<ApiResponse<SerializedVehicleDtos.VehicleUnitView>> register(
            @Valid @RequestBody SerializedVehicleDtos.RegisterVehicleUnitRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView created = service.registerVehicle(req, actorId, demo);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(demo ? ApiResponse.ok(created, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(created, "Vehicle unit registered"));
    }

    @PostMapping("/{id}/assign-warehouse")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitView> assignWarehouse(
            @PathVariable UUID id,
            @Valid @RequestBody SerializedVehicleDtos.AssignWarehouseRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView updated = service.assignWarehouse(id, req, actorId, demo);
        return demo ? ApiResponse.ok(updated, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(updated, "Warehouse assigned");
    }

    @PostMapping("/{id}/transfer")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitView> transfer(
            @PathVariable UUID id,
            @Valid @RequestBody SerializedVehicleDtos.TransferVehicleRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView updated = service.transferVehicle(id, req, actorId, demo);
        return demo ? ApiResponse.ok(updated, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(updated, "Vehicle transferred");
    }

    @PostMapping("/{id}/quality")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitView> qualityAction(
            @PathVariable UUID id,
            @Valid @RequestBody SerializedVehicleDtos.QualityActionRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView updated = service.applyQualityAction(id, req, actorId, demo);
        return demo ? ApiResponse.ok(updated, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(updated, "Quality status updated");
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitView> transitionStatus(
            @PathVariable UUID id,
            @Valid @RequestBody SerializedVehicleDtos.TransitionStatusRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView updated = service.transitionStatus(id, req, actorId, demo);
        return demo ? ApiResponse.ok(updated, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(updated, "Lifecycle status updated");
    }

    @PostMapping("/{id}/components/swap")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER') and hasAuthority('INVENTORY_WRITE')")
    public ApiResponse<SerializedVehicleDtos.VehicleUnitView> swapComponent(
            @PathVariable UUID id,
            @Valid @RequestBody SerializedVehicleDtos.SwapComponentRequest req,
            Authentication auth
    ) {
        UUID actorId = erpSecurityService.requirePrincipal(auth).userId();
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleUnitView updated = service.swapComponent(id, req, actorId, demo);
        return demo ? ApiResponse.ok(updated, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(updated, "Component swapped");
    }

    @GetMapping("/reconcile")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','INVENTORY_MANAGER','DISTRIBUTOR') or hasAuthority('INVENTORY_READ')")
    public ApiResponse<SerializedVehicleDtos.VehicleReconciliationReport> reconcile(Authentication auth) {
        boolean demo = demoWorkspaceService.isDemo(auth);
        SerializedVehicleDtos.VehicleReconciliationReport report = service.reconcile(demo);
        return demo ? ApiResponse.ok(report, DemoWorkspaceService.DEMO_BANNER) : ApiResponse.ok(report);
    }
}
