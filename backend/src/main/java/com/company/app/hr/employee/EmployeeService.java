package com.company.app.hr.employee;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import com.company.app.security.user.Role;
import com.company.app.security.user.UserAccount;
import com.company.app.security.user.UserAccountRepository;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto> list(CurrentUser currentUser) {
        List<Employee> employees;
        if (currentUser.isAdmin() || currentUser.isHr()) {
            employees = employeeRepository.findAllByOrderByEmployeeCodeAsc();
        } else if (currentUser.isManager()) {
            employees = employeeRepository.findByDepartmentIdOrderByEmployeeCodeAsc(currentUser.departmentId());
        } else {
            employees = employeeRepository.findById(currentUser.employeeId()).stream().toList();
        }

        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));
        return employees.stream().map(e -> toDto(e, deptMap.get(e.getDepartmentId()))).toList();
    }

    @Transactional(readOnly = true)
    public EmployeeDto getById(UUID id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
        Department dept = departmentRepository.findById(employee.getDepartmentId()).orElse(null);
        return toDto(employee, dept);
    }

    @Transactional
    public EmployeeDto create(CreateEmployeeRequest request) {
        return create(request, null);
    }

    @Transactional
    public EmployeeDto create(CreateEmployeeRequest request, CurrentUser currentUser) {
        Role assignedRole = request.role() != null ? request.role() : Role.STAFF;
        if (currentUser != null && currentUser.isHr() && assignedRole == Role.ADMIN) {
            throw new BusinessRuleException("Chỉ Giám Đốc mới có quyền cấp tài khoản ADMIN");
        }
        String code = request.employeeCode().trim().toUpperCase();
        String email = request.email().trim().toLowerCase();
        if (employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Employee code already exists: " + code);
        }
        if (employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Email already exists: " + email);
        }
        Department dept = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));

        Employee emp = new Employee();
        emp.setEmployeeCode(code);
        emp.setFullName(request.fullName().trim());
        emp.setEmail(email);
        emp.setJobTitle(request.jobTitle().trim());
        emp.setDepartmentId(dept.getId());
        emp.setBaseSalary(request.baseSalary());
        emp.setCommissionRate(request.commissionRate());
        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setHireDate(request.hireDate() != null ? request.hireDate() : LocalDate.now());
        Employee saved = employeeRepository.save(emp);

        if (request.username() != null && !request.username().isBlank()) {
            String username = request.username().trim();
            if (userAccountRepository.findByUsername(username).isPresent()) {
                throw new BusinessRuleException("Username already exists: " + username);
            }
            if (request.password() == null || request.password().length() < 6) {
                throw new BusinessRuleException("Password must be at least 6 characters when creating login account");
            }
            UserAccount account = new UserAccount();
            account.setUsername(username);
            account.setPasswordHash(passwordEncoder.encode(request.password()));
            account.setRole(assignedRole);
            account.setEmployeeId(saved.getId());
            account.setDepartmentId(dept.getId());
            account.setEnabled(true);
            userAccountRepository.save(account);
        }

        auditLogService.recordAllowed("EMPLOYEE_CREATED", "Employee", saved.getId().toString(),
                "Created employee " + saved.getEmployeeCode());
        return toDto(saved, dept);
    }

    @Transactional
    public EmployeeDto update(UUID id, UpdateEmployeeRequest request) {
        return update(id, request, null);
    }

    @Transactional
    public EmployeeDto update(UUID id, UpdateEmployeeRequest request, CurrentUser currentUser) {
        Employee emp = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
        if (currentUser != null && id.equals(currentUser.employeeId()) && request.status() == EmployeeStatus.INACTIVE) {
            throw new BusinessRuleException("Không thể tự sa thải / ngừng kích hoạt tài khoản đang đăng nhập");
        }
        if (request.status() == EmployeeStatus.INACTIVE && emp.getStatus() == EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("Việc sa thải nhân sự phải thực hiện qua quy trình Đề xuất -> Giám đốc duyệt -> HR thực thi");
        }
        if (request.jobTitle() != null && !request.jobTitle().isBlank()) {
            emp.setJobTitle(request.jobTitle().trim());
        }
        if (request.baseSalary() != null) {
            emp.setBaseSalary(request.baseSalary());
        }
        if (request.commissionRate() != null) {
            emp.setCommissionRate(request.commissionRate());
        }
        EmployeeStatus previousStatus = emp.getStatus();
        if (request.status() != null) {
            emp.setStatus(request.status());
            userAccountRepository.findByEmployeeId(emp.getId()).ifPresent(account -> {
                account.setEnabled(request.status() == EmployeeStatus.ACTIVE);
                userAccountRepository.save(account);
            });
        }
        Employee saved = employeeRepository.save(emp);
        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);

        String action = "EMPLOYEE_UPDATED";
        String detail = "Updated employee " + saved.getEmployeeCode();
        if (request.status() != null && request.status() != previousStatus) {
            action = request.status() == EmployeeStatus.INACTIVE ? "EMPLOYEE_DEACTIVATED" : "EMPLOYEE_REACTIVATED";
            detail = (request.status() == EmployeeStatus.INACTIVE ? "Deactivated" : "Reactivated")
                    + " employee " + saved.getEmployeeCode();
        }
        auditLogService.recordAllowed(action, "Employee", saved.getId().toString(), detail);
        return toDto(saved, dept);
    }

    private EmployeeDto toDto(Employee e, Department dept) {
        return new EmployeeDto(
                e.getId(),
                e.getEmployeeCode(),
                e.getFullName(),
                e.getEmail(),
                e.getJobTitle(),
                e.getDepartmentId(),
                dept != null ? dept.getCode() : null,
                dept != null ? dept.getName() : null,
                e.getBaseSalary(),
                e.getCommissionRate(),
                e.getStatus(),
                e.getHireDate()
        );
    }

    public record EmployeeDto(
            UUID id,
            String employeeCode,
            String fullName,
            String email,
            String jobTitle,
            UUID departmentId,
            String departmentCode,
            String departmentName,
            BigDecimal baseSalary,
            BigDecimal commissionRate,
            EmployeeStatus status,
            LocalDate hireDate
    ) {
    }

    public record CreateEmployeeRequest(
            @NotBlank(message = "Employee code is required") String employeeCode,
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            @NotBlank(message = "Job title is required") String jobTitle,
            @NotNull(message = "Department is required") UUID departmentId,
            @NotNull(message = "Base salary is required") @DecimalMin("0.0") BigDecimal baseSalary,
            @NotNull(message = "Commission rate is required") @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal commissionRate,
            LocalDate hireDate,
            String username,
            String password,
            Role role
    ) {
    }

    public record UpdateEmployeeRequest(
            String jobTitle,
            @DecimalMin("0.0") BigDecimal baseSalary,
            @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal commissionRate,
            EmployeeStatus status
    ) {
    }
}
