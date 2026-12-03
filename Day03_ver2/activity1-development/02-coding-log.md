# WB-3 · Activity 1 · Bước 2 — Coding Log

## Coding task đã thực hiện

Human đã duyệt [Development Context](01-development-context.md) và cho phép riêng Bước 2. T10a: điểm đọc fixture staff trong app workshop độc lập, không mount vào server chính. Day02 là căn cứ riêng cho workshop, không phải Frozen Spec WB-3.

## File hoặc thành phần đã thay đổi

- `src/middleware/demoAuth.js`: tách factory để tái sử dụng middleware với nguồn danh tính fixture; export `demoAuth` hiện có vẫn dùng `authService` thật.
- [`02-t10a-workshop.js`](02-t10a-workshop.js) — source Bước 2: app không tự mở cổng, dùng danh tính giả cố định, xác thực rồi kiểm `requireRole("staff")` trước handler đọc. Không đổi endpoint hiện có, DB, UI hay guard role.
- `00-task-plan.md`, `01-development-context.md`: ghi quyết định Human và checkpoint.

## Business Rules đã hiện thực

- `D02:Q05`, BR hiện hành, `D02:AC-05-03`: chỉ staff đã xác thực tới tầng đọc; patient bị guard trả 403 trước khi đọc. Danh tính fixture thiếu hoặc không khớp bị trả 401. Không thêm role mới; mã trạng thái phản ánh middleware/workshop, không chốt contract nghiệp vụ.

## Giả định và giới hạn

- App fixture chỉ dùng cô lập trong workshop, không deploy hoặc mount vào app chính. ID fixture không phải credentials thật. Path và payload fixture không phải contract waitlist. Q11 còn Open.

## Nội dung còn lại và checkpoint

- Không làm T10 đầy đủ, AC-05-01/02 với dữ liệu thật, API nghiệp vụ, DB, UI, unit test hoặc Activity 2.
- `node --check` qua cho cả hai file JS; `git diff --check` qua; IDE không báo lỗi lint ở hai file JS. Chưa chạy runtime, chưa xác minh hành vi bằng test.
- **Human đã duyệt Coding Bước 2 của T10a để chuyển sang Unit Testing (Bước 3).** Kết quả Bước 3 ghi riêng tại [03-unit-test-report.md](03-unit-test-report.md); chờ Human duyệt trước Bước 4.
