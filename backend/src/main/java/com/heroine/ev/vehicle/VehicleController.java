package com.heroine.ev.vehicle;

import com.heroine.ev.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/vehicles")
@Tag(name = "Vehicle Catalog", description = "Read-only vehicle portfolio endpoints")
public class VehicleController {

    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping
    @Operation(summary = "List active HEROINE-EV vehicles")
    public ApiResponse<List<VehicleDtos.VehicleSummary>> listVehicles() {
        return ApiResponse.ok(vehicleService.listActiveVehicles());
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get vehicle detail, variants, and specifications by slug")
    public ApiResponse<VehicleDtos.VehicleDetail> getVehicle(@PathVariable String slug) {
        return ApiResponse.ok(vehicleService.getVehicleBySlug(slug));
    }
}
