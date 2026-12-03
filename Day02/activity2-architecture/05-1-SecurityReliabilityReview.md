# Activity 2 — 5.1 Security & Reliability Review

Căn cứ: `WB-2_1.pdf` tr.20–21, [Blueprint](04-ArchitectureBlueprint.md) được duyệt để review, [Architecture Decision](03-ArchitectureDecision.md) A chỉ cho workshop và [package Activity 1](../README.md#activity-1--requirements). Đánh giá thiết kế; chưa kiểm chứng runtime, chưa duyệt kết quả Bước 5.

## Top Risk Review

| Tình huống rủi ro | Tác động | Mitigation đề xuất | Human cần quyết định? |
|---|---|---|---|
| SR-01 — **Bắt buộc:** Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời. | **Cao — Waitlist/Appointment/Slot, M2/M4/A4/A5.** Hai offer hiệu lực đã vi phạm AC-03-03; có thể đặt trùng hoặc mất lịch cũ. | Kiểm owner và hiệu lực trong giao dịch; dùng chung kiểm soát booking và index một lịch hoạt động/slot. Kiểm cả tranh chấp với đặt trực tiếp và bảo toàn lịch cũ. AC-03-03/05; AC-04-07/11/13. | Có: xác nhận cơ chế đồng bộ và bằng chứng; không đổi BR. |
| SR-02 — **Bắt buộc:** Notification gửi thất bại nhưng offer vẫn đang đếm thời gian. | **Cao — Waitlist/UI/sweep, M2/M3/A3/A8.** Offer chỉ trong MedBook; lỗi công bố/đọc/hiển thị làm bệnh nhân bỏ lỡ cơ hội. Báo bác sĩ khi xác nhận là luồng riêng M5. | Theo dõi khả năng công bố/đọc; phục hồi không tạo offer trùng. Nếu đã có T, không tự gia hạn khi thử lại; không thêm email/SMS. Kiểm riêng lỗi báo bác sĩ sau khi xác nhận kênh. AC-03-01; AC-04-06/10; Q07/Q09. | Có: xác định T kỹ thuật, xử lý lỗi trước/sau T và kênh báo bác sĩ. |
| SR-03 — **Bắt buộc:** Bệnh nhân chấp nhận offer đã hết hạn. | **Cao — API phản hồi/Waitlist/sweep, M3/M4/A3.** Có thể đặt sai hoặc xung đột với lượt mời kế tiếp. | Kiểm thời gian phía server, quyền, slot và trạng thái trong giao dịch. Kiểm trước/đúng/sau T+60; tại/sau mốc không cập nhật lịch, giữ mục chờ và xét tiếp nếu slot trống. Không chờ sweep để hết hiệu lực. AC-04-06/09/10. | Có: xác nhận cách đo T và bằng chứng; mốc T+60 đã chốt. |
| SR-04 — Role/owner hoặc phạm vi dữ liệu không nhất quán. | **Cao — Auth, API, UI và log, A6.** Có thể lộ dữ liệu hoặc ghi phản hồi thay. | Kiểm role/owner phía server; tối thiểu hóa trường dữ liệu và log; dùng dữ liệu giả cho workshop. AC-03-06, AC-04-08, AC-05-03. | Có: Q11 về phạm vi staff, validate, audit và retention. |
| SR-05 — Lỗi sau commit mở slot; sweep và gọi đồng bộ giao nhau. | **Cao — Appointment/Waitlist/sweep, A8.** Mất lượt xét, trùng offer hoặc sai thứ tự. | Đánh giá dấu vết bền cùng commit; xử lý lặp an toàn, đọc lại trạng thái, giữ thứ tự R-02. Kiểm phục hồi và rollback còn offer. | Có: định danh đợt, lưu dấu vết, ngưỡng phục hồi và rollback. |
| SR-06 — Hai slot cạnh tranh cùng bệnh nhân hoặc lỗi giữa đổi lịch. | **Cao — Waitlist/Appointment/Data, M2/M4/A4/A5.** Trùng lịch hoặc mất lịch cũ; index theo slot không đủ. | Dùng kiểm soát nhất quán theo bệnh nhân/slot, đổi lịch nguyên tử; kiểm lỗi giữa đặt mới và giải phóng cũ. AC-03-03/08, AC-04-02/04/12/13. | Có: xác nhận tham chiếu lịch cũ, bằng chứng giao dịch và rủi ro còn lại. |

## Blocker / Human Checkpoint

- **Nghiệm thu Must:** Cần xác nhận T kỹ thuật, định danh đợt/thứ tự, tham chiếu lịch cũ, rút khi còn offer và phục hồi sau commit. Chưa có bằng chứng runtime cho các tình huống bắt buộc, quyền hoặc giao dịch.
- **Production:** Chưa xác nhận hai tích hợp thật, kênh báo bác sĩ, ngoại lệ sau xác nhận, dữ liệu thật, tải/phục hồi/rollback và chỉ số.
- Human xác nhận mức độ, chọn mitigation, phân loại blocker và quyết định chấp nhận rủi ro/chuyển bước. Không sửa Business Rules.
