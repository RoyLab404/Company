package com.company.app.hr.payroll;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PayrollRepository extends JpaRepository<Payroll, UUID> {

    List<Payroll> findAllByOrderByPeriodMonthDescCreatedAtDesc();

    List<Payroll> findByPeriodMonthOrderByNetSalaryDesc(String periodMonth);

    Optional<Payroll> findByEmployeeIdAndPeriodMonth(UUID employeeId, String periodMonth);
}
