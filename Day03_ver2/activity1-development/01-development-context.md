# WB-3 · Activity 1 · Bước 1 — Development Context

**Task ID:** WL-05 · **Tên:** Staff xem danh sách chờ chỉ đọc. **Mục tiêu:** Staff mở danh sách trên main app MedBook, đọc từ PostgreSQL qua API dành riêng cho staff. Human đã chọn pilot gồm nền PostgreSQL cần thiết và UI staff ([Bước 0](00-task-plan.md)). **Related US:** `D02:US-05`. US-01/02 vẫn thuộc scope tổng, không dựng luồng patient trong pilot.

**Nguồn:** `WB-3_4.pdf` tr. 6–8 (Bước 1); Day02 [Stories](../../Day02/activity1-requirements/03-UserStories.md), [AC](../../Day02/activity1-requirements/04-AcceptanceCriteria.md), [BR/Q](../../Day02/activity1-requirements/02-BusinessRules.md), [Blueprint](../../Day02/activity2-architecture/04-ArchitectureBlueprint.md), [Design Context](../../Day02/activity2-architecture/06-DesignContext.md). Day02 là căn cứ workshop, không thay Frozen Spec. **Hiện có** = quan sát tĩnh checkout, chưa xác minh runtime/DB; **đã chốt** = quyết định Human; **đề xuất** = cách dùng cần review, không phải contract.

## 1. Requirement, AC và business rules

- **`D02:AC-05-01` / Q11:** Staff đăng nhập xem mục chờ. Human đã chốt đúng bốn trường trên API và UI: **tên bệnh nhân, bác sĩ, khung giờ mong muốn, trạng thái**. Không trả số điện thoại, thông tin y tế hoặc trường hồ sơ khác; staff không ghi/sửa/rút mục.
- **`D02:AC-05-03` / Q05:** Patient không xem được danh sách, kể cả gọi API trực tiếp; không cấp quyền Doctor/Admin. Áp quyền ở backend trước khi đọc dữ liệu; UI chỉ giới hạn điều hướng/hiển thị.
- **`D02:AC-05-02`:** Chỉ giữ khả năng đọc độc lập với slot; không tuyên bố đạt AC gốc về tìm ứng viên. Không có offer, matching/FIFO, sweep, thông báo, tự đặt/đổi lịch hoặc chỉnh lịch/slot hiện hành.

## 2. Module và UI

- **Hiện có:** `public/index.html` có vùng `staffView`; `public/js/main.js` phân vùng theo role và nạp lịch/slot staff; `public/js/views/staff.js` hiện chỉ xử lý hai luồng đó. `public/js/api.js` có `api()` (gắn `X-Demo-User-Id`, đọc `payload.data`) và `escapeHtml()`; `public/js/ui.js` có mẫu chip cho lịch/slot.
- **Dự kiến dùng:** Tái sử dụng shell staff, tiện ích API và escape nội dung; thêm vùng đọc waitlist riêng, không dùng trạng thái lịch/slot làm trạng thái waitlist. Không thêm nút ghi. Căn cứ: `AC-05-01/03`, bốn trường Human chốt.

## 3. API, service và xác thực

- **Hiện có:** `server.js` mount auth, doctor và appointment dưới `/api`, có xử lý lỗi chung. `src/routes/appointments.routes.js` có `GET /api/appointments` làm mẫu: `demoAuth` → `requireRole("staff")` → tầng nghiệp vụ. Checkout không có router/service/repository đọc waitlist đang hoạt động trong main app; `GET /api/waitlist` trong Design Context là mô tả lịch sử, không phải contract hiện tại.
- **Dự kiến dùng:** API đọc riêng theo convention Router; tái sử dụng `src/middleware/demoAuth.js` và `src/middleware/requireRole.js`. `demoAuth` hiện dùng `createDemoAuth` với `src/services/authService.js` để tra danh tính qua `src/repositories/userRepository.js` và gắn `req.user`; guard quyết định theo role đã tra, không theo role client khai. Không đổi auth hoặc dùng service lịch hẹn để lấy dữ liệu waitlist. Căn cứ: `AC-05-03`, Q05.
- **Giới hạn:** Auth bằng header demo chỉ dùng môi trường workshop cô lập, không coi là auth production. Phân biệt patient đã xác thực bị chặn bởi guard với request thiếu/sai danh tính. Giữ hành vi middleware hiện có, không tự chốt mã lỗi mới.

## 4. Dữ liệu, DTO và trạng thái

- **Hiện có:** `src/db/migrate.js` khai báo `patients` (có `id`, `name`, `phone`), `users` (role và `patient_id`), `doctors` (`id`, `name`), `specializations`, `slots`, `appointments`. Không khai báo bảng waitlist trong migration checkout. `src/db/pool.js` có helper truy vấn PostgreSQL có tham số.
- **Dự kiến dùng:** Nền PG cho mục chờ lưu liên kết patient/doctor, khung giờ mong muốn, trạng thái mục chờ; projection đọc dùng `patients.name` và `doctors.name`. ID liên kết chỉ dùng nội bộ; chỉ chọn bốn trường đã chốt, không lấy nguyên bản ghi, không chọn `patients.phone`, không dùng dữ liệu lịch/slot làm nguồn cho khung giờ mong muốn hoặc trạng thái. Tên bảng/cột, kiểu thời gian, enum và DTO keys chưa chốt. Căn cứ: `AC-05-01`, Q11 và scope Human.
- **Demo nếu cần:** Vì chưa có US-01, đề xuất mục chờ tổng hợp trong PostgreSQL dev/test cô lập, gắn patient/doctor tổng hợp; không dùng dữ liệu cá nhân thật và không trả fixture hard-code qua API. `src/db/seed.js` là điểm tham khảo dữ liệu demo; nhánh reset hiện `TRUNCATE … CASCADE`, cần rà ảnh hưởng tới quan hệ mới. Không chọn/chạy seed hoặc reset ở bước này.

## 5. Conventions, phụ thuộc và rủi ro

- **Conventions checkout:** CommonJS phía server, Express Router dưới `/api`, lỗi chuyển vào middleware chung; ES modules phía browser; truy vấn bind tham số, nội dung hiển thị được escape. Tái sử dụng mẫu hiện có, không thêm framework hoặc endpoint ghi. Căn cứ: các file trên và `AC-05-01/03`.
- **Phụ thuộc:** Nền PG (phần WL-00 cần cho pilot), hồ sơ patient/doctor, auth staff/patient demo và shell staff. Không phụ thuộc WL-01/02 hay nghiệp vụ offer. Cần xác nhận migration/schema thực tế và fixture trước khi có thể đọc thật; mock không chứng minh nối PG.
- **Rủi ro:** Dùng truy vấn/DTO chung dễ lộ `phone`; chỉ ẩn ở UI không đủ. Fixture rỗng/sai role có thể làm nhầm kết quả đọc và phân quyền; seed reset có thể ảnh hưởng dữ liệu liên kết. Không suy kết quả kiểm thử từ đọc mã.

## 6. Open — cần Human xác nhận

- **Q11 đã chốt riêng:** Bốn trường staff, không điện thoại/y tế. **Còn mở:** định dạng và múi giờ khung mong muốn, validation, nhãn/phạm vi trạng thái, có hiển thị mục đã rút không, retention/audit. Không suy từ trạng thái slot/lịch hoặc các nhánh offer của Day02.
- **Kỹ thuật cần xác nhận:** schema/migration và contract API (route, keys, định dạng, hành vi danh sách rỗng/lỗi), môi trường PostgreSQL dev/test và cách nạp/dọn dữ liệu tổng hợp. Không xem đề xuất ở trên là quyết định Human.

## Checkpoint Human Review

**Bước 0 đã duyệt chọn WL-05, gồm nền PG và UI staff; Bước 1 chờ Human duyệt context.** Review đúng US/AC/BR và biên không offer; xác nhận reuse, DTO, trạng thái, phụ thuộc, rủi ro và các mục Open cần chốt trước khi chuyển bước. [Bản lưu checkpoint T10a](01-development-context-t10a-archive.md) chỉ là lịch sử; gate cũ không áp dụng. Không viết code, chạy test, lập blueprint coding hoặc sang Bước 2.
