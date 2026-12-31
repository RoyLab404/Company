CREATE TABLE products (
    id             UUID PRIMARY KEY,
    sku            VARCHAR(40)    NOT NULL UNIQUE,
    name           VARCHAR(150)   NOT NULL,
    category       VARCHAR(80)    NOT NULL,
    unit_price     NUMERIC(15, 2) NOT NULL CHECK (unit_price > 0),
    stock_quantity INTEGER        NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    active         BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    id           UUID PRIMARY KEY,
    order_id     UUID           NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
    product_id   UUID           NOT NULL REFERENCES products(id),
    product_name VARCHAR(150)   NOT NULL,
    quantity     INTEGER        NOT NULL CHECK (quantity > 0),
    unit_price   NUMERIC(15, 2) NOT NULL CHECK (unit_price > 0),
    line_total   NUMERIC(15, 2) NOT NULL CHECK (line_total > 0),
    created_at   TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ    NOT NULL DEFAULT now()
);

ALTER TABLE payrolls
    ADD COLUMN working_days        NUMERIC(4, 1)  NOT NULL DEFAULT 22.0,
    ADD COLUMN overtime_hours      NUMERIC(5, 2)  NOT NULL DEFAULT 0.00,
    ADD COLUMN overtime_pay        NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN insurance_deduction NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN tax_deduction       NUMERIC(15, 2) NOT NULL DEFAULT 0.00;

CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY,
    user_id    UUID         NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ  NOT NULL,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON products, order_items, refresh_tokens TO company_app;

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items FORCE ROW LEVEL SECURITY;

CREATE POLICY order_items_access_policy ON order_items
    USING (
        EXISTS (
            SELECT 1 FROM sales_orders o WHERE o.id = order_items.order_id
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM sales_orders o WHERE o.id = order_items.order_id
        )
    );

-- Seed 6 Enterprise Products & Services
INSERT INTO products (id, sku, name, category, unit_price, stock_quantity, active) VALUES
    ('01940000-0020-7000-8000-000000000001', 'PRD-ERP-01', 'Gói Enterprise ERP Core (Năm)',     'Phần mềm',    95000000.00,  45, TRUE),
    ('01940000-0020-7000-8000-000000000002', 'PRD-POS-02', 'Bộ thiết bị & phần mềm POS',        'Phần cứng',   40000000.00,  60, TRUE),
    ('01940000-0020-7000-8000-000000000003', 'PRD-CLD-03', 'Hạ tầng Cloud & Server mở rộng',     'Hạ tầng',     65000000.00, 100, TRUE),
    ('01940000-0020-7000-8000-000000000004', 'PRD-BI-04',  'Module BI Analytics & Dashboard',   'Phần mềm',    45000000.00,  80, TRUE),
    ('01940000-0020-7000-8000-000000000005', 'PRD-SEC-05', 'Gói Kiểm toán & Bảo mật API BOLA',  'Dịch vụ',     35000000.00,  50, TRUE),
    ('01940000-0020-7000-8000-000000000006', 'PRD-SUP-06', 'Gói Triển khai & Bảo trì 24/7',     'Dịch vụ',     25000000.00, 120, TRUE);

-- Seed line items for key December & November orders
INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, line_total) VALUES
    ('01940000-0021-7000-8000-000000000001', '01940000-0005-7000-8000-000000000001', '01940000-0020-7000-8000-000000000001', 'Gói Enterprise ERP Core (Năm)', 1, 95000000.00, 95000000.00),
    ('01940000-0021-7000-8000-000000000002', '01940000-0005-7000-8000-000000000002', '01940000-0020-7000-8000-000000000003', 'Hạ tầng Cloud & Server mở rộng', 1, 65000000.00, 65000000.00),
    ('01940000-0021-7000-8000-000000000003', '01940000-0005-7000-8000-000000000003', '01940000-0020-7000-8000-000000000002', 'Bộ thiết bị & phần mềm POS', 2, 40000000.00, 80000000.00),
    ('01940000-0021-7000-8000-000000000004', '01940000-0005-7000-8000-000000000005', '01940000-0020-7000-8000-000000000001', 'Gói Enterprise ERP Core (Năm)', 1, 95000000.00, 95000000.00),
    ('01940000-0021-7000-8000-000000000005', '01940000-0005-7000-8000-000000000005', '01940000-0020-7000-8000-000000000006', 'Gói Triển khai & Bảo trì 24/7', 1, 25000000.00, 25000000.00),
    ('01940000-0021-7000-8000-000000000006', '01940000-0005-7000-8000-000000000006', '01940000-0020-7000-8000-000000000004', 'Module BI Analytics & Dashboard', 1, 45000000.00, 45000000.00),
    ('01940000-0021-7000-8000-000000000007', '01940000-0005-7000-8000-000000000006', '01940000-0020-7000-8000-000000000006', 'Gói Triển khai & Bảo trì 24/7', 1, 30000000.00, 30000000.00),
    ('01940000-0021-7000-8000-000000000008', '01940000-0005-7000-8000-000000000007', '01940000-0020-7000-8000-000000000001', 'Gói Enterprise ERP Core (Năm)', 1, 95000000.00, 95000000.00),
    ('01940000-0021-7000-8000-000000000009', '01940000-0005-7000-8000-000000000007', '01940000-0020-7000-8000-000000000004', 'Module BI Analytics & Dashboard', 1, 45000000.00, 45000000.00);
