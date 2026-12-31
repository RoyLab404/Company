package com.company.app.hr.employee;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EmployeeRepository extends JpaRepository<Employee, UUID> {

    List<Employee> findAllByOrderByEmployeeCodeAsc();

    List<Employee> findByDepartmentIdOrderByEmployeeCodeAsc(UUID departmentId);

    Optional<Employee> findByIdAndDepartmentId(UUID id, UUID departmentId);

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmailIgnoreCase(String email);
}
