package com.company.app.hr.department;

import com.company.app.common.ApiResponse;
import com.company.app.common.BusinessRuleException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/hr/departments")
public class DepartmentController {

    private final DepartmentRepository departmentRepository;

    public DepartmentController(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<DepartmentDto>> list() {
        List<DepartmentDto> items = departmentRepository.findAllByOrderByCodeAsc().stream()
                .map(d -> new DepartmentDto(d.getId(), d.getCode(), d.getName()))
                .toList();
        return ApiResponse.ok(items);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Transactional
    public ApiResponse<DepartmentDto> create(@Valid @RequestBody CreateDepartmentRequest request) {
        String code = request.code().trim().toUpperCase();
        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Department code already exists: " + code);
        }
        Department dept = new Department();
        dept.setCode(code);
        dept.setName(request.name().trim());
        Department saved = departmentRepository.save(dept);
        return ApiResponse.ok(new DepartmentDto(saved.getId(), saved.getCode(), saved.getName()));
    }

    public record DepartmentDto(UUID id, String code, String name) {
    }

    public record CreateDepartmentRequest(
            @NotBlank(message = "Department code is required") String code,
            @NotBlank(message = "Department name is required") String name
    ) {
    }
}
