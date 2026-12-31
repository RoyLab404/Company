# Company Ops Suite

Company Ops Suite quản lý bán hàng và nhân sự trong cùng một hệ thống. Khách hàng xem danh mục sản phẩm và gửi yêu cầu báo giá trên trang công khai. Nhân viên xử lý đơn hàng, theo dõi chỉ tiêu, chấm công và xem bảng lương trên trang nội bộ theo quyền được cấp. Doanh số từ đơn đã thanh toán được dùng để tính hoa hồng trong kỳ lương.

## Chạy bằng Docker Compose

Yêu cầu Docker và Docker Compose. Từ thư mục gốc của dự án, chạy với cấu hình mặc định dành cho môi trường phát triển:

```bash
docker compose up -d --build
```

| Địa chỉ | Chức năng |
| --- | --- |
| [localhost:3000](http://localhost:3000/) | Danh mục sản phẩm và gửi yêu cầu báo giá |
| [localhost:3000/login](http://localhost:3000/login) | Đăng nhập hệ thống nội bộ |
| [localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html) | Tài liệu và thử nghiệm API qua Swagger UI |
| [localhost:8080/actuator/health](http://localhost:8080/actuator/health) | Kiểm tra trạng thái backend |

PostgreSQL lưu dữ liệu trong volume `postgres_data`. Khi khởi động, Flyway áp dụng migration để tạo schema và nạp dữ liệu mẫu vào cơ sở dữ liệu mới. Dùng `docker compose logs -f backend` để theo dõi quá trình khởi động, hoặc `docker compose down` để dừng hệ thống và giữ lại dữ liệu.

### Tài khoản mẫu

Các tài khoản dưới đây dùng mật khẩu `Password@123` trên cơ sở dữ liệu mới nạp dữ liệu mẫu.

| Tài khoản | Vai trò | Phạm vi và tác vụ chính |
| --- | --- | --- |
| `admin` | `ADMIN` | Quản trị toàn công ty, quản lý sản phẩm, duyệt hồ sơ sa thải và xem nhật ký kiểm toán. |
| `hr_manager` | `HR` | Quản lý hồ sơ nhân sự, phòng ban, chấm công và bảng lương. Có thể thực thi hồ sơ sa thải đã được duyệt. |
| `manager_a`, `manager_b` | `MANAGER` | Quản lý khách hàng, đơn hàng, nhân sự và chỉ tiêu trong phòng ban được giao. Có thể duyệt nghỉ phép và đề xuất sa thải trong phạm vi phòng ban. |
| `staff_a1`, `staff_a2`, `staff_b1` | `STAFF` | Làm việc với khách hàng và đơn hàng được giao, theo dõi chỉ tiêu, chấm công và xem phiếu lương của cá nhân. |

## Chức năng

| Màn hình | Tác vụ |
| --- | --- |
| `/` | Xem và lọc sản phẩm, dự toán chi phí và gửi yêu cầu báo giá. |
| `/app` | Theo dõi doanh thu đã thanh toán, tiến độ chỉ tiêu, quỹ lương và trạng thái đơn hàng theo quyền truy cập. |
| `/app/orders` | Quản lý khách hàng, đơn hàng và yêu cầu báo giá. Đơn hàng hỗ trợ nhiều sản phẩm, tính giá ở backend, cập nhật tồn kho và xuất Excel. |
| `/app/products` | Xem danh mục và tồn kho. Quản trị viên có thể thêm và cập nhật sản phẩm. |
| `/app/targets` | Thiết lập và theo dõi chỉ tiêu doanh số theo tháng. |
| `/app/employees` | Quản lý phòng ban, hồ sơ nhân viên, chấm công, nghỉ phép và hồ sơ sa thải. Khi hồ sơ sa thải được thực thi, hệ thống chuyển nhân viên sang trạng thái ngừng hoạt động và vô hiệu hóa tài khoản liên kết. |
| `/app/payrolls` | Lập bảng lương tháng từ ngày công, giờ làm thêm, hoa hồng từ đơn `PAID` và các khoản khấu trừ theo công thức hệ thống. Hỗ trợ xuất Excel và tải phiếu lương PDF. |
| `/app/audit-logs` | Quản trị viên tra cứu các sự kiện được ghi vào nhật ký kiểm toán. |

## Kiến trúc và phân quyền

- [`frontend/`](frontend/) dùng React 19, TypeScript, Vite và Tailwind CSS. Trong Docker Compose, Nginx phục vụ giao diện và chuyển tiếp yêu cầu `/api/` đến backend.
- [`backend/`](backend/) dùng Java 25, Spring Boot, Spring Security và Spring Data JPA. API sử dụng JWT cho phiên đăng nhập, xoay vòng refresh token và hỗ trợ thu hồi phiên khi đăng xuất.
- PostgreSQL 16 lưu dữ liệu. [`db-init/`](db-init/) tạo vai trò cơ sở dữ liệu dùng khi ứng dụng chạy. [Các migration Flyway](backend/src/main/resources/db/migration/) quản lý schema, chính sách Row-Level Security (RLS) và dữ liệu mẫu.

Spring Security kiểm tra vai trò và `AccessGuard` kiểm tra quyền trên các đối tượng như đơn hàng, hồ sơ nhân viên và phiếu lương. Với các bảng có chính sách RLS, PostgreSQL áp dụng phạm vi truy cập dựa trên vai trò, nhân viên và phòng ban của phiên ứng dụng.

## Phát triển cục bộ

Yêu cầu Java 25, Node.js 24 và Docker Compose. Các lệnh dưới đây dùng cổng và thông tin kết nối mặc định. Khởi động PostgreSQL từ thư mục gốc:

```bash
docker compose up -d --wait postgres
```

Khởi động backend và frontend trong hai terminal riêng, mỗi terminal bắt đầu từ thư mục gốc:

```bash
cd backend
./mvnw spring-boot:run
```

```bash
cd frontend
npm ci
npm run dev
```

Mở [localhost:5173](http://localhost:5173/). Vite chuyển tiếp các yêu cầu `/api/` đến backend tại cổng `8080`.

### Kiểm thử và dựng frontend

Chạy kiểm thử backend với PostgreSQL dành cho phát triển đang hoạt động:

```bash
cd backend
./mvnw test
```

Từ thư mục gốc, dựng frontend và kiểm tra kiểu TypeScript:

```bash
cd frontend
npm ci
npm run build
```

### Cấu hình môi trường

Docker Compose đọc `.env` nếu có. Dùng [`.env.example`](.env.example) làm mẫu cho cấu hình PostgreSQL. Khi chạy backend trực tiếp, đặt các biến môi trường như `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_ADMIN_USER`, `DB_ADMIN_PASSWORD`, `APP_DB_USER` và `APP_DB_PASSWORD` theo kết nối thực tế.

Script trong [`db-init/`](db-init/) tạo vai trò ứng dụng khi PostgreSQL khởi tạo volume mới. Nếu thay đổi thông tin kết nối của vai trò ứng dụng, cấu hình vai trò tương ứng trong PostgreSQL để khớp với backend. Trước khi triển khai lên môi trường thật, cấu hình `JWT_SECRET` riêng, thay mật khẩu cơ sở dữ liệu mặc định và đổi mật khẩu hoặc vô hiệu hóa các tài khoản mẫu.
