package com.company.app.sales.target;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SalesTargetRepository extends JpaRepository<SalesTarget, UUID> {

    List<SalesTarget> findAllByOrderByPeriodMonthDesc();

    List<SalesTarget> findByPeriodMonthOrderByTargetAmountDesc(String periodMonth);

    Optional<SalesTarget> findByEmployeeIdAndPeriodMonth(UUID employeeId, String periodMonth);
}
