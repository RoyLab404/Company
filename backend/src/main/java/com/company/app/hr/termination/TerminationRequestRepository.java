package com.company.app.hr.termination;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface TerminationRequestRepository extends JpaRepository<TerminationRequest, UUID> {
    List<TerminationRequest> findAllByOrderByCreatedAtDesc();
    List<TerminationRequest> findByDepartmentIdOrderByCreatedAtDesc(UUID departmentId);
    boolean existsByEmployeeIdAndStatusIn(UUID employeeId, Collection<TerminationStatus> statuses);
}
