GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO company_app;

-- Enable and force Row-Level Security on sensitive business tables.
-- Session variables are injected per transaction via RlsAspect:
--   app.user_role: ADMIN | MANAGER | STAFF
--   app.employee_id: UUID string
--   app.department_id: UUID string

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees FORCE ROW LEVEL SECURITY;

CREATE POLICY employees_access_policy ON employees
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;

CREATE POLICY customers_access_policy ON customers
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND owner_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND owner_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

ALTER TABLE sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_orders FORCE ROW LEVEL SECURITY;

CREATE POLICY sales_orders_access_policy ON sales_orders
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND sales_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND sales_employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

ALTER TABLE sales_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_targets FORCE ROW LEVEL SECURITY;

CREATE POLICY sales_targets_access_policy ON sales_targets
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

ALTER TABLE attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendances FORCE ROW LEVEL SECURITY;

CREATE POLICY attendances_access_policy ON attendances
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );

ALTER TABLE payrolls ENABLE ROW LEVEL SECURITY;
ALTER TABLE payrolls FORCE ROW LEVEL SECURITY;

CREATE POLICY payrolls_access_policy ON payrolls
    USING (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
        OR (
            current_setting('app.user_role', true) = 'STAFF'
            AND employee_id = NULLIF(current_setting('app.employee_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.user_role', true) = 'ADMIN'
        OR (
            current_setting('app.user_role', true) = 'MANAGER'
            AND department_id = NULLIF(current_setting('app.department_id', true), '')::uuid
        )
    );
