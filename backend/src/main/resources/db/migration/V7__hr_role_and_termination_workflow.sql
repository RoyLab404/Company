-- 1. Expand user_accounts role constraint to include HR
ALTER TABLE user_accounts DROP CONSTRAINT IF EXISTS user_accounts_role_check;
ALTER TABLE user_accounts
    ADD CONSTRAINT user_accounts_role_check
        CHECK (role IN ('ADMIN', 'HR', 'MANAGER', 'STAFF'));

-- 2. Seed HR Department, HR Manager Employee & Account (password: Password@123)
INSERT INTO departments (id, code, name) VALUES
    ('01940000-0000-7000-8000-000000000004', 'HR', 'Phòng Nhân Sự');

INSERT INTO employees (
    id, employee_code, full_name, email, job_title,
    department_id, base_salary, commission_rate, status, hire_date
) VALUES (
    '01940000-0001-7000-8000-000000000007',
    'EMP-007',
    'Lê Thị Nhân Sự',
    'hr@company.local',
    'Trưởng Phòng Nhân Sự',
    '01940000-0000-7000-8000-000000000004',
    26000000.00,
    0.0000,
    'ACTIVE',
    '2024-02-01'
);

INSERT INTO user_accounts (id, username, password_hash, role, employee_id, department_id, enabled) VALUES
    (
        '01940000-0002-7000-8000-000000000007',
        'hr_manager',
        '$2a$10$N5JBMwWNC9XIFxzNxFnx8O9SbPwq2KaL.yxMC4XkUftgFPyh4thH2',
        'HR',
        '01940000-0001-7000-8000-000000000007',
        '01940000-0000-7000-8000-000000000004',
        TRUE
    );

-- 3. Multi-step Termination Proposal -> CEO Approval -> HR Execution Workflow Table
CREATE TABLE termination_requests (
    id             UUID PRIMARY KEY,
    request_code   VARCHAR(40) NOT NULL UNIQUE,
    employee_id    UUID        NOT NULL REFERENCES employees(id),
    department_id  UUID        NOT NULL REFERENCES departments(id),
    requested_by   UUID        NOT NULL REFERENCES employees(id),
    approved_by    UUID        REFERENCES employees(id),
    executed_by    UUID        REFERENCES employees(id),
    reason         TEXT        NOT NULL,
    effective_date DATE        NOT NULL,
    status         VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL'
        CHECK (status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXECUTED')),
    review_note    TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    executed_at    TIMESTAMPTZ
);

CREATE INDEX idx_termination_requests_emp ON termination_requests(employee_id);
CREATE INDEX idx_termination_requests_status ON termination_requests(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON termination_requests TO company_app;

ALTER TABLE termination_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE termination_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY termination_requests_access_policy ON termination_requests
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

-- 4. Update PostgreSQL Row-Level Security Policies for 4-Role Isolation
DROP POLICY IF EXISTS employees_access_policy ON employees;
CREATE POLICY employees_access_policy ON employees
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    )
    WITH CHECK (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
    );

DROP POLICY IF EXISTS attendances_access_policy ON attendances;
CREATE POLICY attendances_access_policy ON attendances
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    )
    WITH CHECK (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    );

-- Payrolls: ADMIN and HR have full company scope; MANAGER and STAFF see strictly own payslips
DROP POLICY IF EXISTS payrolls_access_policy ON payrolls;
CREATE POLICY payrolls_access_policy ON payrolls
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    )
    WITH CHECK (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
    );

-- Sales Orders & Targets: HR has read-only aggregate access (for payroll commission & dashboard), blocked from direct sales mutations
DROP POLICY IF EXISTS sales_orders_access_policy ON sales_orders;
CREATE POLICY sales_orders_access_policy ON sales_orders
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR sales_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR sales_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    );

DROP POLICY IF EXISTS sales_targets_access_policy ON sales_targets;
CREATE POLICY sales_targets_access_policy ON sales_targets
    USING (
        current_setting('app.user_role', true) IN ('ADMIN', 'HR')
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );
