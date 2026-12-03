# WB-3 · Activity 1 — API thực tế WL-01

- **Endpoint:** `POST /api/waitlist`, JSON, trong Express main app. Dùng `X-Demo-User-Id` với tài khoản demo role `patient`; chủ mục lấy từ `req.user.patientId`. Trường ngoài hợp đồng như `patientId` hoặc `status` trong body không được dùng.
- **Body:** `doctorId` là JSON number nguyên dương trong miền PostgreSQL integer; `date` là ngày lịch hợp lệ `YYYY-MM-DD`; `startTime` và `endTime` dạng `HH:mm` (00:00–23:59), bắt đầu trước kết thúc trong cùng ngày. Giá trị giờ địa phương bệnh viện, không offset/múi giờ.
- **200** cho cả mục mới và mục trùng `waiting`: `{ data: { id, doctorId, date, startTime, endTime, status } }`; `id` và `doctorId` là số; `status` là `waiting`. Cùng chủ, bác sĩ, ngày và hai giờ trả cùng mục hiện có khi còn `waiting`.
- **Lỗi:** `{ error: string }`. `400` dữ liệu nghiệp vụ không hợp lệ; `401` thiếu hoặc không xác thực được danh tính demo; `403` role không phải patient; `404` doctor không tồn tại với dữ liệu hợp lệ; `500` lỗi máy chủ không được xử lý riêng.
- **Tác động:** chỉ lưu mục chờ, không giữ/đặt slot, không sửa lịch, không tạo offer; không có API đọc/rút trong WL-01. Demo auth không phải xác thực production.

Nguồn: [route](../../src/routes/waitlist.routes.js), [service](../../src/services/waitlistService.js), [repository](../../src/repositories/waitlistRepository.js), [migration](../../src/db/migrate.js), [auth](../../src/services/authService.js), [Express](../../server.js).
