# Company Ops Suite — Sales & HR Management Dashboard

Hệ thống quản lý vận hành doanh nghiệp (Kinh doanh & Nhân sự) xây dựng bằng **Java 25 + Spring Boot 4**, **PostgreSQL 16 (Row-Level Security)** và **React 19 + TypeScript + Tailwind CSS v4**, tập trung vào liên kết dữ liệu Sales → Hoa hồng → Bảng lương và phòng thủ lỗ hổng **BOLA / IDOR** đa lớp.

## 1. Kiến trúc & Ngăn xếp công nghệ

- **Backend:** Java 25, Spring Boot 4.1.4, Spring Security 7 (Stateless JWT + Refresh Token rotation + Rate Limiting), Spring Data JPA, Flyway, Apache POI (`.xlsx`), OpenPDF (`.pdf`), `uuid-creator` (`UUIDv7`), SpringDoc OpenAPI (`/swagger-ui.html`).
- **Database:** PostgreSQL 16 với tài khoản runtime `company_app` (`NOSUPERUSER NOBYPASSRLS`) để bắt buộc thực thi Row-Level Security.
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Recharts.

## 2. Cơ chế chống BOLA / IDOR (3 lớp)

1. **Public ID (`UUIDv7`):** Toàn bộ tài nguyên sử dụng `UUIDv7`, loại bỏ ID số tự tăng tuần tự.
2. **Kiểm tra quyền đối tượng (`AccessGuard`):** `@PreAuthorize("@accessGuard.canAccess*(#id, authentication)")` kiểm tra quyền trên từng đơn hàng, khách hàng, phiếu lương, phiếu lương PDF, hồ sơ nhân viên, chấm công và chỉ tiêu trước khi vào nghiệp vụ. Danh tính luôn lấy từ `SecurityContext`.
3. **Khóa phạm vi ở tầng DB (`RlsAspect` + PostgreSQL RLS):** AOP tiêm `set_config('app.user_role'|'app.employee_id'|'app.department_id', ..., true)` vào đầu mỗi transaction; mọi câu truy vấn vi phạm phạm vi đều bị PostgreSQL chặn và mọi ngoại lệ `AccessDeniedException` được ghi vào bảng `audit_logs`.

## 3. Chức năng chính

- **Trang giới thiệu & báo giá khách hàng (`/`):** Trang công khai đồng bộ danh mục sản phẩm & tồn kho trực tiếp từ PostgreSQL (`/api/public/products`), bộ lọc theo phân loại, cửa sổ xem chi tiết, công cụ dự toán chi phí theo quy mô và giỏ yêu cầu báo giá gửi trực tiếp về CRM (`/api/public/inquiries`).
- **Tổng quan Điều hành (`/app`):** KPI doanh thu PAID, tiến độ chỉ tiêu (GoalRing), quỹ lương (Bar Sparkline), biến động 6 tháng (AreaChart), tỷ trọng phòng ban (Donut), bảng xếp hạng kinh doanh và phân bổ trạng thái đơn.
- **Đơn hàng, Sản phẩm & Khách hàng (`/app/orders`, `/app/products`):** Danh mục sản phẩm/kho, tiếp nhận yêu cầu báo giá từ khách hàng, tạo đơn hàng nhiều dòng tự tính giá từ máy chủ và trừ/hoàn tồn kho, phân trang/tìm kiếm phía server, xuất Excel (`.xlsx`).
- **Chỉ tiêu doanh số (`/app/targets`):** Thiết lập và theo dõi tỷ lệ đạt KPI theo tháng.
- **Nhân sự & Chấm công (`/app/employees`):** Quản lý nhân viên, chấm công/xin nghỉ phép và phê duyệt theo phòng ban.
- **Bảng lương & Hoa hồng (`/app/payrolls`):** Tự động tính ngày công, OT (×1.5), hoa hồng từ đơn `PAID`, BHXH/BHYT/BHTN (10.5%), thuế TNCN lũy tiến, xuất Excel (`.xlsx`) và tải phiếu lương PDF (`/api/hr/payrolls/{id}/payslip`).
- **Bảo mật & Phiên (`/app/audit-logs`, đổi mật khẩu, `/login`):** Nhật ký `ALLOWED` / `DENIED`, làm mới token (`/api/auth/refresh`), thu hồi phiên (`/api/auth/logout`) và đổi mật khẩu (`/api/auth/change-password`).

## 4. Phân quyền vai trò & Tài khoản khởi tạo hệ thống

Các tài khoản khởi tạo mặc định phục vụ cấu hình ban đầu (khuyến nghị đổi mật khẩu ngay qua `/api/auth/change-password` khi đưa vào vận hành chính thức):

| Tài khoản | Vai trò | Phạm vi dữ liệu |
| :--- | :--- | :--- |
| `admin` | `ADMIN` | Toàn công ty + chốt lương + thêm nhân viên/sản phẩm + xem Audit Log |
| `manager_a` | `MANAGER` | Phòng Kinh doanh A (xem đơn/lương/nhân sự phòng A, duyệt nghỉ phép, đánh dấu `PAID`) |
| `manager_b` | `MANAGER` | Phòng Kinh doanh B |
| `staff_a1`, `staff_a2` | `STAFF` | Chỉ khách hàng, đơn hàng, chỉ tiêu và phiếu lương của cá nhân |
| `staff_b1` | `STAFF` | Chỉ dữ liệu cá nhân tại phòng B |

## 5. Hướng dẫn chạy

### Chạy phát triển (Local)
```bash
# 1. Khởi động PostgreSQL
docker compose up -d postgres

# 2. Chạy kiểm thử tích hợp (bao gồm BolaSecurityIntegrationTest) & khởi động Backend
cd backend && ./mvnw test && ./mvnw spring-boot:run

# 3. Khởi động Frontend
cd frontend && npm install && npm run dev
```
- Frontend: `http://127.0.0.1:5173`
- Swagger API Docs: `http://localhost:8080/swagger-ui.html`

### Chạy toàn bộ hệ thống bằng Docker Compose
```bash
docker compose up --build -d
```
- Web UI (Nginx): `http://localhost:3000`
- Backend API: `http://localhost:8080`
