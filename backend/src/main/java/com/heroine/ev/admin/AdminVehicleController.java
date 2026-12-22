package com.heroine.ev.admin;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.vehicle.VehicleDtos;
import com.heroine.ev.vehicle.VehicleService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/vehicles")
@Tag(name = "Admin Vehicles", description = "RBAC-protected vehicle catalog management (soft-deactivate, never hard-delete)")
public class AdminVehicleController {

    private final VehicleService vehicleService;

    public AdminVehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "List all vehicles including inactive")
    public ApiResponse<List<VehicleDtos.AdminVehicleView>> listAll() {
        return ApiResponse.ok(vehicleService.listAllForAdmin());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Create a new vehicle record")
    public ResponseEntity<ApiResponse<VehicleDtos.AdminVehicleView>> create(
            @Valid @RequestBody VehicleDtos.CreateVehicleRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(vehicleService.createVehicle(request, principal.userId()), "Vehicle created"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Update an existing vehicle record")
    public ApiResponse<VehicleDtos.AdminVehicleView> update(
            @PathVariable UUID id,
            @Valid @RequestBody VehicleDtos.UpdateVehicleRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(vehicleService.updateVehicle(id, request, principal.userId()), "Vehicle updated");
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Activate or deactivate a vehicle (never hard-deletes)")
    public ApiResponse<VehicleDtos.AdminVehicleView> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody VehicleDtos.UpdateVehicleStatusRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(
                vehicleService.updateVehicleStatus(id, request.active(), principal.userId()),
                "Vehicle status updated"
        );
    }
}
