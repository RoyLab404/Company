package com.company.app.hr.attendance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {

    List<Attendance> findAllByOrderByWorkDateDescCreatedAtDesc();

    Optional<Attendance> findByEmployeeIdAndWorkDate(UUID employeeId, LocalDate workDate);

    List<Attendance> findByEmployeeIdAndWorkDateBetween(UUID employeeId, LocalDate start, LocalDate end);
}
