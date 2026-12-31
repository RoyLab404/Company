CREATE TABLE departments (
    id          UUID PRIMARY KEY,
    code        VARCHAR(32)  NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE employees (
    id              UUID PRIMARY KEY,
    employee_code   VARCHAR(32)    NOT NULL UNIQUE,
    full_name       VARCHAR(150)   NOT NULL,
    email           VARCHAR(150)   NOT NULL UNIQUE,
    job_title       VARCHAR(100)   NOT NULL,
    department_id   UUID           NOT NULL REFERENCES departments(id),
    base_salary     NUMERIC(15, 2) NOT NULL CHECK (base_salary >= 0),
    commission_rate NUMERIC(5, 4)  NOT NULL DEFAULT 0.0500 CHECK (commission_rate >= 0 AND commission_rate <= 1),
    status          VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    hire_date       DATE           NOT NULL,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE TABLE user_accounts (
    id            UUID PRIMARY KEY,
    username      VARCHAR(80)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'STAFF')),
    employee_id   UUID         NOT NULL UNIQUE REFERENCES employees(id),
    department_id UUID         NOT NULL REFERENCES departments(id),
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE customers (
    id                UUID PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    email             VARCHAR(150),
    phone             VARCHAR(40),
    company_name      VARCHAR(150),
    owner_employee_id UUID         NOT NULL REFERENCES employees(id),
    department_id     UUID         NOT NULL REFERENCES departments(id),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE sales_orders (
    id                UUID PRIMARY KEY,
    order_code        VARCHAR(40)    NOT NULL UNIQUE,
    customer_id       UUID           NOT NULL REFERENCES customers(id),
    sales_employee_id UUID           NOT NULL REFERENCES employees(id),
    department_id     UUID           NOT NULL REFERENCES departments(id),
    total_amount      NUMERIC(15, 2) NOT NULL CHECK (total_amount > 0),
    status            VARCHAR(20)    NOT NULL CHECK (status IN ('DRAFT', 'CONFIRMED', 'PAID', 'CANCELLED')),
    order_date        DATE           NOT NULL,
    paid_at           TIMESTAMPTZ,
    note              TEXT,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE TABLE sales_targets (
    id            UUID PRIMARY KEY,
    employee_id   UUID           NOT NULL REFERENCES employees(id),
    department_id UUID           NOT NULL REFERENCES departments(id),
    period_month  VARCHAR(7)     NOT NULL,
    target_amount NUMERIC(15, 2) NOT NULL CHECK (target_amount > 0),
    created_at    TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ    NOT NULL DEFAULT now(),
    UNIQUE (employee_id, period_month)
);

CREATE TABLE attendances (
    id            UUID PRIMARY KEY,
    employee_id   UUID          NOT NULL REFERENCES employees(id),
    department_id UUID          NOT NULL REFERENCES departments(id),
    work_date     DATE          NOT NULL,
    status        VARCHAR(20)   NOT NULL CHECK (status IN ('PRESENT', 'LEAVE_REQUESTED', 'LEAVE_APPROVED', 'LEAVE_REJECTED', 'ABSENT')),
    work_hours    NUMERIC(4, 2) NOT NULL DEFAULT 8.00 CHECK (work_hours >= 0 AND work_hours <= 24),
    note          TEXT,
    approved_by   UUID          REFERENCES employees(id),
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    UNIQUE (employee_id, work_date)
);

CREATE TABLE payrolls (
    id                UUID PRIMARY KEY,
    employee_id       UUID           NOT NULL REFERENCES employees(id),
    department_id     UUID           NOT NULL REFERENCES departments(id),
    period_month      VARCHAR(7)     NOT NULL,
    base_salary       NUMERIC(15, 2) NOT NULL CHECK (base_salary >= 0),
    sales_revenue     NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (sales_revenue >= 0),
    commission_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (commission_amount >= 0),
    bonus             NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (bonus >= 0),
    deduction         NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (deduction >= 0),
    net_salary        NUMERIC(15, 2) NOT NULL CHECK (net_salary >= 0),
    status            VARCHAR(20)    NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'FINALIZED', 'PAID')),
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    UNIQUE (employee_id, period_month)
);

CREATE TABLE audit_logs (
    id             UUID PRIMARY KEY,
    actor_user_id  UUID,
    actor_username VARCHAR(80),
    actor_role     VARCHAR(20),
    action         VARCHAR(80)  NOT NULL,
    resource_type  VARCHAR(60),
    resource_id    VARCHAR(64),
    endpoint       VARCHAR(255),
    http_method    VARCHAR(16),
    outcome        VARCHAR(20)  NOT NULL CHECK (outcome IN ('ALLOWED', 'DENIED')),
    detail         TEXT,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_employees_dept ON employees(department_id);
CREATE INDEX idx_customers_owner ON customers(owner_employee_id);
CREATE INDEX idx_customers_dept ON customers(department_id);
CREATE INDEX idx_sales_orders_emp_date ON sales_orders(sales_employee_id, order_date);
CREATE INDEX idx_sales_orders_dept_status ON sales_orders(department_id, status);
CREATE INDEX idx_sales_targets_dept_period ON sales_targets(department_id, period_month);
CREATE INDEX idx_attendances_dept_date ON attendances(department_id, work_date);
CREATE INDEX idx_payrolls_dept_period ON payrolls(department_id, period_month);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
