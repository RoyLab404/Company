package com.company.app.sales.order;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sales/orders")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
public class SalesOrderController {

    private final SalesOrderService salesOrderService;

    public SalesOrderController(SalesOrderService salesOrderService) {
        this.salesOrderService = salesOrderService;
    }

    @GetMapping
    public ApiResponse<List<SalesOrderService.SalesOrderDto>> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String periodMonth,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(salesOrderService.list(status, periodMonth, currentUser));
    }

    @GetMapping("/search")
    public ApiResponse<Page<SalesOrderService.SalesOrderDto>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String periodMonth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(salesOrderService.search(q, status, periodMonth, page, size, currentUser));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportExcel(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String periodMonth,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        byte[] bytes = salesOrderService.exportExcel(status, periodMonth, currentUser);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=sales-orders.xlsx")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@accessGuard.canAccessOrder(#id, authentication)")
    public ApiResponse<SalesOrderService.SalesOrderDto> getById(@PathVariable UUID id) {
        return ApiResponse.ok(salesOrderService.getById(id));
    }

    @PostMapping
    @PreAuthorize("@accessGuard.canAccessCustomer(#request.customerId(), authentication)")
    public ApiResponse<SalesOrderService.SalesOrderDto> create(
            @Valid @RequestBody SalesOrderService.CreateOrderRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(salesOrderService.create(request, currentUser));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@accessGuard.canAccessOrder(#id, authentication)")
    public ApiResponse<SalesOrderService.SalesOrderDto> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody SalesOrderService.UpdateOrderStatusRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(salesOrderService.updateStatus(id, request.status(), currentUser));
    }
}
