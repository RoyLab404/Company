package com.company.app.sales.target;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/sales/targets")
public class SalesTargetController {

    private final SalesTargetService salesTargetService;

    public SalesTargetController(SalesTargetService salesTargetService) {
        this.salesTargetService = salesTargetService;
    }

    @GetMapping
    public ApiResponse<List<SalesTargetService.SalesTargetDto>> list(
            @RequestParam(required = false) String periodMonth,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(salesTargetService.list(periodMonth, currentUser));
    }

    @PutMapping
    @PreAuthorize("@accessGuard.canManageTarget(#request.employeeId(), authentication)")
    public ApiResponse<SalesTargetService.SalesTargetDto> upsert(
            @Valid @RequestBody SalesTargetService.UpsertTargetRequest request
    ) {
        return ApiResponse.ok(salesTargetService.upsert(request));
    }
}
