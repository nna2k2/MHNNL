# WB-3 · Activity 1 — Ghi chú trình bày 5 phút

1. **0:00–1:00 · Task.** [Kế hoạch](00-task-plan.md) chia feature thành ghi danh, rút, staff xem, xét/công bố offer, xem offer, chấp nhận/đặt/đổi và từ chối/hết hạn. Human chọn duy nhất WL-01 (US-01).
2. **1:00–2:00 · Hiện thực.** Biểu mẫu MedBook patient → `POST /api/waitlist` → service → PostgreSQL. Giờ địa phương giữ nguyên; gửi trùng trả mục đang chờ; không tác động lịch/slot. [Hợp đồng](05-api-specification.md).
3. **2:00–3:00 · Xác minh.** 62/62 đạt: 13 unit, 47 regression, 2 tích hợp handler UI trên PostgreSQL. Smoke concurrency trước đó tách riêng. Review sửa reset/phản hồi phiên cũ, thêm bằng chứng hai trạng thái lịch; không có chạy browser. [Review](04-review-report.md).
4. **3:00–4:00 · Human–AI.** AI rà checkout, đề xuất lát cắt, viết mã/test, phát hiện khoảng trống bằng chứng. Human chọn task, chốt giờ/trùng/lỗi và duyệt xử lý hai Major, giữ Minor bộ lọc. Quyết định nghiệp vụ không tự suy từ fixture.
5. **4:00–5:00 · Quality Gate.** AI đề xuất PASS; Human chốt **PASS – Ready for QA** dựa trên phạm vi, kiểm thử và review. Còn giới hạn demo auth, DOM mô phỏng và kiểm trực tiếp đổi phiên. Đây là bàn giao QA, không phải duyệt release. [Handoff](05-development-handoff.md).
