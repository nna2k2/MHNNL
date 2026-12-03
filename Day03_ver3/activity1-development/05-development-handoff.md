# WB-3 · Activity 1 · Bước 5 — Development Quality Gate WL-01

Căn cứ WB-3_4.pdf, tr. 12–13, [Task Plan](00-task-plan.md), [Development Context](01-development-context.md), [Coding Log](02-coding-log.md), [Unit Test Report](03-unit-test-report.md) và [Code Review](04-review-report.md).

1. **Đạt — Đúng phạm vi.** Chỉ WL-01: UI patient → Express/demo auth → PostgreSQL, gồm reset và chặn phản hồi UI cũ. Không giữ slot, đặt lịch, tạo offer hoặc mở sandbox route.
2. **Đạt — Rule và tiêu chí pilot đã hiện thực.** US-01/Q02–Q03 và quyết định Human: ghi ngày/giờ địa phương, lấy chủ từ auth, lỗi 400/404, trả mục `waiting` khi trùng. P-01a/b là tiêu chí pilot, không phải AC chính thức Day02. Hai ca handler UI có/chưa có lịch lưu đúng dữ liệu và không đổi lịch/slot; smoke Bước 2 kiểm quyền, chủ mục và trùng đồng thời.
3. **Đạt — Unit test chạy đạt.** 13/13 WL-01; cả lượt `npm test` trên PostgreSQL 16 tạm đạt 62/62, gồm 47 regression baseline và 2 ca tích hợp handler UI. Lint và `git diff --check` đạt.
4. **Đạt — Code Review hoàn thành.** Human duyệt xử lý hai Major: reset form và bảo vệ khỏi phản hồi phiên cũ (R-01), thêm bằng chứng hai trạng thái lịch (R-02). Giữ Minor R-03 theo quyết định Human.
5. **Đạt — Không còn Critical chưa xử lý.** Không có finding Critical trong phạm vi review WL-01; không phải kết luận mức sẵn sàng production.
6. **Đạt — Giới hạn và rủi ro được ghi nhận.** Bộ lọc bác sĩ còn ảnh hưởng form (R-03); demo auth chỉ dùng demo. Tích hợp UI dùng DOM mô phỏng, chưa thao tác browser hay xác nhận tương tác đổi phiên trực tiếp. Không suy rộng bằng chứng sang production.

**AI recommendation: PASS – Ready for QA.** Đủ bằng chứng để đề nghị bàn giao pilot; không đồng nghĩa QA đã chạy hoặc đã đạt. Điểm còn lại cần nhắc khi Human cân nhắc bàn giao: kiểm thực tế đổi phiên và thao tác browser, cùng Minor R-03.

**Human Decision: PASS – Ready for QA.** Human duyệt bàn giao v3 WL-01. Cho phép Activity 2 Bước 1 (QA Context); không phải quyết định phát hành hoặc duyệt thiết kế/chạy test QA.

Tài liệu kèm: [API thực tế](05-api-specification.md), [trình bày 5 phút](05-activity1-presentation.md), [QA Context](../activity2-qa/01-qa-context.md).
