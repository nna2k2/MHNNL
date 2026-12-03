# WB-3 · Activity 2 — Ghi chú trình bày 5 phút

1. **0:00–1:15 · QA Strategy.** Chọn API + integration trên Express và PostgreSQL 16 local cô lập, dữ liệu tổng hợp. Kiểm hợp đồng lẫn kết quả lưu thật và ranh giới lịch/slot; không chạy E2E trình duyệt.
2. **1:15–2:30 · QA Findings.** 8/8 đạt, không có defect mới. Patient có/chưa có lịch đều ghi danh; lỗi và quyền demo đúng mã; gửi lặp tuần tự trả cùng mục; lịch/slot không đổi ở các ca ghi danh. Dev 62/62 và smoke đồng thời là bằng chứng riêng, không cộng vào QA.
3. **2:30–3:45 · Human–AI Collaboration.** AI hỗ trợ truy vết tiêu chí sang kịch bản, chạy test và tách khoảng trống khỏi defect. Human duyệt phạm vi API + integration, xác nhận 8/8 và duyệt phân tích; quyết định cuối về rủi ro vẫn thuộc Human.
4. **3:45–5:00 · QA Assessment.** AI đề xuất **Ready with Known Risks**, chỉ cho WL-01 workshop. Chưa kiểm trực tiếp UI đổi phiên, QA chưa lặp smoke đồng thời, Minor R-03 còn mở. [QA Assessment](04-qa-assessment.md): **Human chốt Ready with Known Risks cho workshop**; không duyệt production.
