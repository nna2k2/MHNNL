# API specification — T01, ghi nhận checkout cho bàn giao QA

**Phạm vi:** Chỉ `POST /api/waitlist` của T01. Đây là hành vi đọc từ mã, **không phải hợp đồng mới đã duyệt** hoặc kết quả HTTP runtime. Tham chiếu [Context](01-development-context.md), [Coding Log](02-coding-log.md) và [Handoff](05-development-handoff.md).

## Giao diện quan sát tĩnh

- **Route:** `POST /api/waitlist`, JSON; `server.js:16–31`, `src/routes/waitlist.routes.js:8–22`.
- **Danh tính:** `demoAuth` tra tài khoản từ `X-Demo-User-Id`, `requireRole("patient")` giới hạn role. Owner lấy từ `req.user.patientId` (hồ sơ, không phải user ID); không lấy từ body. Cơ chế chỉ dành cho demo, không khẳng định xác thực production.
- **Body checkout:** `doctorId`, `date`, `fromTime`, `toTime`; service yêu cầu đủ, bác sĩ ID nguyên dương trong miền int32 và tồn tại, ngày lịch `YYYY-MM-DD`, giờ `HH:mm` hoặc `HH:mm:ss`, bắt đầu trước kết thúc. Không suy ra timezone hoặc quy tắc ngày quá khứ/tương lai. Căn cứ `src/services/waitlistService.js:9–94`.
- **Success checkout:** HTTP `201`, JSON `data` là entry đọc lại. Projection gồm `id`, `patientId`, `doctorId`, `doctorName`, `specialization`, `room`, `date`, `fromTime`, `toTime`, `status`, `createdAt`. Giờ trả đến phút. Repo ghi `waiting`, chỉ ghi `waitlist_entries` trên đường đăng ký; không ghi lịch, slot hay offer. Căn cứ `src/repositories/waitlistRepository.js:3–30,62–80`.
- **Lỗi quan sát từ mã:** demo auth không nhận diện tài khoản `401`; role không phù hợp hoặc patient ID không hợp lệ `403`; đầu vào thiếu/sai `400`; không có bác sĩ `404`; middleware trung tâm dùng `statusCode` hoặc `500`, JSON `error`. Không coi mã, thông báo hoặc hành vi lỗi là AC T01; lỗi sau INSERT vẫn là R03.
- **Chỉ để tham chiếu:** `GET /api/my-waitlist` là đường đọc hiện có theo owner; có thể hỗ trợ quan sát, không phải API cần thay đổi hay AC bắt buộc.

## Điểm demo đã được Human duyệt

Một bệnh nhân demo đã đăng nhập, chưa có lịch, tự ghi danh. Quan sát mục `waiting` thuộc chính bệnh nhân đó, đúng bác sĩ, ngày và khung giờ demo; không tạo/đổi lịch hoặc tạo offer. Dùng dữ liệu giả, không cấm người có lịch ghi danh. Phê duyệt không chốt schema payload/response, status, lỗi, policy trùng mục, retention/audit hoặc AC tổng quát US-01. Unit test mock chỉ hỗ trợ logic service–repository; HTTP/ownership và PostgreSQL thật là khoảng trống chuyển QA, chưa thực hiện Activity 2.
