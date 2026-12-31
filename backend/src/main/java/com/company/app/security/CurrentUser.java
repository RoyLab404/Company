package com.company.app.security;

import com.company.app.security.user.Role;

import java.util.UUID;

public record CurrentUser(
        UUID userId,
        String username,
        Role role,
        UUID employeeId,
        UUID departmentId
) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public boolean isHr() {
        return role == Role.HR;
    }

    public boolean isManager() {
        return role == Role.MANAGER;
    }

    public boolean isStaff() {
        return role == Role.STAFF;
    }
}
