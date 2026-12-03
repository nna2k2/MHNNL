# WB-3 · Activity 1 — Ghi chú trình bày 5 phút

1. **0:00–1:00 · Task thực hiện.** Feature được tách thành nền dữ liệu, ghi danh/rút, chọn và phát offer, nối nguồn slot, xem/phản hồi offer, đặt/đổi lịch, xác nhận và đọc danh sách staff. Với `D02:US-05`, T10 đầy đủ cần UI/API/dữ liệu; Human chọn T10a chỉ kiểm quyền đọc API bằng fixture.
2. **1:00–2:00 · Implementation Summary.** `02-t10a-workshop.js` chứa app độc lập. `src/middleware/demoAuth.js` tách factory để dùng nguồn danh tính giả; adapter mặc định vẫn dùng auth thật. Tái sử dụng `requireRole` trước tầng đọc; không đổi endpoint chính, UI hay schema.
3. **2:00–3:00 · Verification.** Workshop 3/3 đạt: staff đọc, patient và request chưa xác thực dừng trước tầng đọc. Review nêu R1 thiếu bằng chứng hồi quy auth chung; suite core chạy 47/47 trên DB tạm. R2 (ID fixture không khớp) và R3 (lỗi đọc) giữ lại; không có Critical được ghi nhận.
4. **3:00–4:00 · Human–AI Collaboration.** AI phân rã, đối chiếu mã, tạo fixture/test và tổng hợp chất lượng. Human chọn Day02 thay thế riêng cho workshop, duyệt T10a/context, quyết định kiểm hồi quy R1 và giữ R2–R3. Day02 không thay Frozen Spec WB-3; Q11 vẫn Open.
5. **4:00–5:00 · Quality Gate Decision.** Human **PASS – Ready for QA** cho T10a workshop: phạm vi rõ, bằng chứng kiểm quyền và hồi quy đạt. Không phải quyết định release hoặc hoàn thành T10; QA chỉ nhận fixture cô lập và các giới hạn đã ghi.

Nguồn: WB-3_4.pdf, Deliverables Activity 1 (offset 535–539); [Quality Gate](05-development-handoff.md).
