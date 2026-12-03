# WB-3 · Activity 1 · Bước 5 — Development Quality Gate

**Task:** `T10a` · **Căn cứ:** WB-3_4.pdf, Bước 5; Day02 được Human duyệt riêng cho workshop, không thay Frozen Spec. **Phạm vi:** kiểm biên đọc fixture staff; chưa Activity 2.

## Sáu tiêu chí WB-3

1. **Đạt — Coding task đúng phạm vi.** [Task Plan](00-task-plan.md), [Context](01-development-context.md) và [Coding Log](02-coding-log.md) giới hạn T10a ở phân quyền đọc fixture. [Source workshop](02-t10a-workshop.js) độc lập, không mount vào server chính. Thay đổi dùng chung là tách factory trong `src/middleware/demoAuth.js`; adapter mặc định vẫn dùng `authService`. Không thêm UI, schema hoặc API waitlist thật.
2. **Đạt — BR/AC liên quan đã hiện thực trong biên T10a.** `D02:US-05`, `D02:Q05`, BR role và lát cắt API của `D02:AC-05-03`: xác thực trước kiểm role; staff đọc fixture, patient đã xác thực nhận `403` và không gọi tầng đọc; thiếu danh tính nhận `401`. Không xác nhận AC-05-01/02 với dữ liệu thật hay hành vi UI.
3. **Đạt — Unit Tests đã chạy và đạt yêu cầu.** [Test workshop](03-t10a-workshop.test.js) chạy lại: **3/3 pass**, 0 fail/skip/cancel, exit 0. [Báo cáo Bước 3](03-unit-test-report.md) giữ bằng chứng ban đầu; [Báo cáo review](04-review-report.md) ghi lần chạy lại. Hồi quy core riêng: **47/47 pass**, 0 fail/skip/cancel, exit 0, với PostgreSQL 16 tạm trên loopback.
4. **Đạt — Code Review hoàn thành.** [Báo cáo review](04-review-report.md) ghi vị trí, severity, tác động, đề xuất và quyết định Human: R1 đã kiểm bằng suite hiện hữu; R2–R3 giữ lại. Không sửa source/test trong lượt này.
5. **Đạt — Không còn Critical Issue chưa xử lý.** Review không ghi nhận Critical. Khoảng trống bằng chứng R1 (Major) đã được xử lý cho phạm vi suite core; không phát hiện hồi quy trong các ca đã chạy.
6. **Đạt — Hạn chế, giả định và rủi ro còn lại đã ghi nhận.** R2 thiếu ca danh tính không khớp fixture; R3 thiếu ca lỗi tầng đọc. Fixture và danh tính tổng hợp chỉ dùng cô lập; không chứng minh auth production. Q11 vẫn mở; route/payload fixture không phải contract chính thức; không dùng dữ liệu thật.

## Kết luận

**AI: PASS – Ready for QA**, chỉ cho lát cắt workshop T10a. Biên role đã được triển khai và kiểm thử; hồi quy core đạt trong môi trường DB test cô lập. Hai Minor giữ lại theo quyết định Human và không chặn đề xuất PASS.

**Human final decision: PASS – Ready for QA.** Human duyệt T10a cho QA workshop, không duyệt phát hành hay T10 đầy đủ. R2–R3 giữ nguyên, Q11 vẫn Open. Bàn giao [đặc tả fixture](05-api-specification.md) và [ghi chú trình bày](05-activity1-presentation.md); Activity 2 chỉ mở Bước 1 để lập QA Context.
