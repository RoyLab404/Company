package com.company.app.sales.customer;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sales/customers")
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ApiResponse<List<CustomerService.CustomerDto>> list(@AuthenticationPrincipal CurrentUser currentUser) {
        return ApiResponse.ok(customerService.list(currentUser));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@accessGuard.canAccessCustomer(#id, authentication)")
    public ApiResponse<CustomerService.CustomerDto> getById(@PathVariable UUID id) {
        return ApiResponse.ok(customerService.getById(id));
    }

    @PostMapping
    public ApiResponse<CustomerService.CustomerDto> create(
            @Valid @RequestBody CustomerService.CreateCustomerRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(customerService.create(request, currentUser));
    }
}
