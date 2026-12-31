CREATE TABLE product_inquiries (
    id             UUID PRIMARY KEY,
    inquiry_code   VARCHAR(40)    NOT NULL UNIQUE,
    customer_name  VARCHAR(150)   NOT NULL,
    company_name   VARCHAR(150),
    email          VARCHAR(150)   NOT NULL,
    phone          VARCHAR(40)    NOT NULL,
    total_estimate NUMERIC(15, 2) NOT NULL DEFAULT 0,
    items_summary  TEXT           NOT NULL,
    note           TEXT,
    status         VARCHAR(20)    NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'CONVERTED', 'CLOSED')),
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_inquiries_created_at ON product_inquiries(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON product_inquiries TO company_app;

INSERT INTO product_inquiries (id, inquiry_code, customer_name, company_name, email, phone, total_estimate, items_summary, note, status) VALUES
    ('01940000-0030-7000-8000-000000000001', 'INQ-202612-001', 'Nguyễn Hải Đăng', 'Công ty Logistics Đông Á', 'dang.nh@donga.vn', '0912345678', 140000000.00, 'Gói Enterprise ERP Core (Năm) x1, Module BI Analytics & Dashboard x1', 'Cần demo triển khai cho 80 nhân sự trong tháng 1', 'NEW'),
    ('01940000-0030-7000-8000-000000000002', 'INQ-202612-002', 'Trần Minh Thư', 'Chuỗi Bán Lẻ Sao Mai', 'thu.tm@saomai.vn', '0987654321', 80000000.00, 'Bộ thiết bị & phần mềm POS x2', 'Báo giá lắp đặt cho 2 chi nhánh tại TP.HCM', 'CONTACTED');
