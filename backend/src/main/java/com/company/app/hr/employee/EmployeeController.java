package com.company.app.hr.employee;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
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
@RequestMapping("/api/hr/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    public ApiResponse<List<EmployeeService.EmployeeDto>> list(@AuthenticationPrincipal CurrentUser currentUser) {
        return ApiResponse.ok(employeeService.list(currentUser));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@accessGuard.canAccessEmployee(#id, authentication)")
    public ApiResponse<EmployeeService.EmployeeDto> getById(@PathVariable UUID id) {
        return ApiResponse.ok(employeeService.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ApiResponse<EmployeeService.EmployeeDto> create(
            @Valid @RequestBody EmployeeService.CreateEmployeeRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(employeeService.create(request, currentUser));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ApiResponse<EmployeeService.EmployeeDto> update(
            @PathVariable UUID id,
            @Valid @RequestBody EmployeeService.UpdateEmployeeRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(employeeService.update(id, request, currentUser));
    }
}
