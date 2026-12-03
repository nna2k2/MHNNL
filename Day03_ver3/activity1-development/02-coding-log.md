# WB-3 · Activity 1 · Bước 2 — Coding log WL-01

## 1. Task và căn cứ

WL-01 / US-01: bệnh nhân tự ghi danh chờ trong main app MedBook. Theo `WB-3_4.pdf`, tr. 8–9 và [Development Context, §4](01-development-context.md): Human duyệt ngày + giờ bắt đầu/kết thúc địa phương bệnh viện, trả mục `waiting` hiện có khi trùng, 400 dữ liệu sai, 404 bác sĩ không tồn tại, lấy chủ mục từ auth và phản hồi trên UI. P-01a/b là tiêu chí pilot, không phải AC chính thức Day02.

## 2. Mã thay đổi và rule đã hiện thực

- [`public/index.html`](../../public/index.html), [`public/js/main.js`](../../public/js/main.js), [`public/js/views/patient.js`](../../public/js/views/patient.js): biểu mẫu patient dùng danh mục bác sĩ và API helper hiện có; hiện xác nhận hoặc lỗi. Xác nhận nói rõ chưa đặt lịch.
- [`server.js`](../../server.js), [`src/routes/waitlist.routes.js`](../../src/routes/waitlist.routes.js): `POST /api/waitlist` trong Express chính, dùng demo auth và role `patient`. Body chỉ đọc `doctorId`, `date`, `startTime`, `endTime`; lấy chủ mục từ `req.user.patientId`. Trả 200 `{ data }` cho cả mục mới và mục trùng. Không dùng route sandbox.
- [`src/services/waitlistService.js`](../../src/services/waitlistService.js): kiểm doctor ID nguyên dương trong miền PostgreSQL integer, ngày lịch `YYYY-MM-DD`, giờ `HH:mm` và bắt đầu trước kết thúc. Dữ liệu sai trả 400; lỗi FK bác sĩ trả 404. Không kiểm đã có lịch hoặc đòi slot trống.
- [`src/db/migrate.js`](../../src/db/migrate.js), [`src/repositories/waitlistRepository.js`](../../src/repositories/waitlistRepository.js): chỉ lưu ID mục, patient, doctor, ngày, hai giờ và trạng thái. PostgreSQL `date`/`time` giữ giá trị đồng hồ địa phương, không chuyển múi giờ. SQL tham số hóa. Unique index có điều kiện cho `waiting` và `ON CONFLICT ... DO UPDATE ... RETURNING` trả cùng bản ghi khi ghi đồng thời; không dùng đọc-trước-ghi. Không ghi `appointments`, `slots` hoặc offer.

## 3. Giả định và giới hạn

Khung trong cùng ngày, chính xác đến phút; giờ kết thúc sau giờ bắt đầu. Không thêm chính sách ngày quá khứ, retention/audit hoặc liên kết lịch cũ. Demo auth không dùng làm xác thực production. Không thay v2. Rút mục, màn staff, offer, ghép slot, thông báo và đổi lịch ngoài pilot.

## 4. Kiểm tra thực tế và checkpoint

- PASS: `git diff --check`, `node --check` cho bảy file JS đã đổi/thêm, `npm run lint`.
- PASS: smoke bằng Express main app và PostgreSQL 16 tạm, migration/seed chạy hai lần; HTML phục vụ có biểu mẫu; 401 khi thiếu auth, 403 staff, 400 ngày sai/giờ bằng nhau, 404 bác sĩ không tồn tại. Tám POST đồng thời trả cùng ID; DB có đúng một mục `waiting` với chủ từ auth mặc dù body có ID khác, ngày/giờ giữ nguyên; snapshot appointments/slots không đổi.
- Chưa thao tác biểu mẫu bằng trình duyệt, chưa kiểm riêng hai tình huống bệnh nhân có/không có lịch, chưa viết bộ unit test Bước 3. Smoke không thay cho các bước đó.

**Human checkpoint:** Rà mã, phạm vi, quyền, dữ liệu và chống trùng trước khi duyệt Bước 3. Dừng ở Bước 2; chưa làm Activity 2.
