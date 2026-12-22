package com.heroine.ev.dealer;

import com.heroine.ev.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dealers")
@Tag(name = "Dealers", description = "Authorized HEROINE-EV studios and experience centres")
public class DealerController {

    private final DealerService dealerService;

    public DealerController(DealerService dealerService) {
        this.dealerService = dealerService;
    }

    @GetMapping
    @Operation(summary = "List active dealers, optionally filtered by city")
    public ApiResponse<List<DealerDtos.DealerView>> list(@RequestParam(required = false) String city) {
        return ApiResponse.ok(dealerService.listDealers(city));
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get dealer profile by slug")
    public ApiResponse<DealerDtos.DealerView> get(@PathVariable String slug) {
        return ApiResponse.ok(dealerService.getBySlug(slug));
    }
}
