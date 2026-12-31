package com.company.app.sales.customer;

import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.security.CurrentUser;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    public CustomerService(
            CustomerRepository customerRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository
    ) {
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> list(CurrentUser currentUser) {
        List<Customer> customers;
        if (currentUser.isAdmin()) {
            customers = customerRepository.findAllByOrderByCreatedAtDesc();
        } else if (currentUser.isManager()) {
            customers = customerRepository.findByDepartmentIdOrderByCreatedAtDesc(currentUser.departmentId());
        } else {
            customers = customerRepository.findByOwnerEmployeeIdOrderByCreatedAtDesc(currentUser.employeeId());
        }

        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        return customers.stream()
                .map(c -> toDto(c, empMap.get(c.getOwnerEmployeeId()), deptMap.get(c.getDepartmentId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerDto getById(UUID id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        Employee emp = employeeRepository.findById(c.getOwnerEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(c.getDepartmentId()).orElse(null);
        return toDto(c, emp, dept);
    }

    @Transactional
    public CustomerDto create(CreateCustomerRequest request, CurrentUser currentUser) {
        Customer c = new Customer();
        c.setName(request.name().trim());
        c.setEmail(request.email() != null ? request.email().trim().toLowerCase() : null);
        c.setPhone(request.phone() != null ? request.phone().trim() : null);
        c.setCompanyName(request.companyName() != null ? request.companyName().trim() : null);
        c.setOwnerEmployeeId(currentUser.employeeId());
        c.setDepartmentId(currentUser.departmentId());

        Customer saved = customerRepository.save(c);
        Employee emp = employeeRepository.findById(saved.getOwnerEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);
        return toDto(saved, emp, dept);
    }

    private CustomerDto toDto(Customer c, Employee emp, Department dept) {
        return new CustomerDto(
                c.getId(),
                c.getName(),
                c.getEmail(),
                c.getPhone(),
                c.getCompanyName(),
                c.getOwnerEmployeeId(),
                emp != null ? emp.getFullName() : null,
                c.getDepartmentId(),
                dept != null ? dept.getName() : null
        );
    }

    public record CustomerDto(
            UUID id,
            String name,
            String email,
            String phone,
            String companyName,
            UUID ownerEmployeeId,
            String ownerEmployeeName,
            UUID departmentId,
            String departmentName
    ) {
    }

    public record CreateCustomerRequest(
            @NotBlank(message = "Customer name is required") String name,
            @Email(message = "Invalid email") String email,
            String phone,
            String companyName
    ) {
    }
}
