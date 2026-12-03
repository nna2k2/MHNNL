# WB-3 · Activity 1 · Bước 2 — Coding Log T10a (lịch sử)

Human đã duyệt context T10a và cho phép Bước 2 riêng cho scope cũ. [`02-t10a-workshop.js`](02-t10a-workshop.js) là app workshop độc lập, không mount vào server chính. `src/middleware/demoAuth.js` tách factory; export `demoAuth` vẫn dùng `authService` thật. Workshop dùng danh tính giả: staff tới tầng fixture, patient nhận 403 trước tầng đọc, danh tính thiếu/sai nhận 401 (`D02:Q05`, `D02:AC-05-03`). Không đổi DB/UI, không chốt Q11/contract và không bao phủ AC-05-01/02.

Kiểm tra lịch sử: syntax hai file JS và `git diff --check` qua, IDE không báo lỗi lint; chưa kiểm runtime trong Bước 2. Human đã duyệt Bước 2 T10a để chuyển sang [Unit Testing T10a](03-unit-test-report.md). Gate đó không áp dụng WL-05.
