# Activity 2 — Nội dung trình bày 5 phút

Theo `WB-2_1.pdf` tr.22. Phương án A đã được Human chọn cho workshop; findings Bước 5 đang chờ Human rà.

## 1. Requirement Impact — 0:30

Ba cụm chịu tác động: **Appointment/Slot** mở slot và bảo vệ giao dịch đặt/đổi; **Waitlist** xét ứng viên, quản lý offer và xét tiếp; **UI/API MedBook** hỗ trợ ghi danh, rút, phản hồi và màn staff. Tái sử dụng Express/auth, PostgreSQL, route đặt/hủy/xác nhận và các điểm nối waitlist/sweep có trong checkout. Cần bổ sung giao diện, khả năng rút, điều phối nhiều slot và dấu vết phục hồi. Có code không đồng nghĩa đã đạt AC.

## 2. Architecture Decision — 1:30

Human chọn **A — điều phối đồng bộ trong MedBook** cho MVP workshop. Express và PostgreSQL giữ quyền sở hữu dữ liệu; sau commit mở slot, ứng dụng gọi điều phối, có sweep nội bộ để xét tiếp và phục hồi theo thiết kế đề xuất. Accept/đổi lịch ghi nguyên tử, không chờ sweep. Hủy lịch dùng luồng hiện hành; đổi lịch bác sĩ và điều chỉnh kế hoạch khám chạy mô phỏng.

Lý do: tận dụng hệ thống hiện có, ít thành phần vận hành, dễ demo ba nguồn. Trade-off workshop đã ghi: ưu tiên đơn giản thay vì tách tải/phục hồi bằng worker; độ trễ và lỗi sau commit cần kiểm chứng. Không coi đây là chấp nhận rủi ro production.

## 3. Interaction Flow — 1:00

Hủy hợp lệ → commit slot `available` → xét slot sớm nhất, đồng hạng theo thứ tự ghi nhận; chọn ứng viên FIFO → công bố offer cho đúng bệnh nhân trong MedBook → accept hợp lệ tạo lịch `booked` ngay; nếu đổi, chỉ giải phóng lịch cũ khi đặt mới thành công → staff xác nhận và bác sĩ được thông báo. Offer không giữ slot; slot bị đặt hoặc tới T+60 thì offer mất hiệu lực ngay. Nếu đổi lỗi, giữ lịch cũ và không tạo lịch mới.

## 4. AI Review Findings — 1:00

Ba rủi ro chính: chấp nhận đồng thời cùng slot, lỗi công bố khi offer đang đếm giờ, và chấp nhận quá hạn. AI đề xuất kiểm soát giao dịch chung, theo dõi công bố/phục hồi không tạo trùng, kiểm hiệu lực phía server tại T+60 không chờ sweep. Ma trận còn chỉ ra US-01/02 thiếu AC riêng và một số BR baseline cần kiểm tương thích. **Nhóm chưa xác nhận findings hoặc chốt điều chỉnh**; trình ý kiến Human tại checkpoint, không gọi đề xuất là quyết định.

## 5. Bàn giao cho AI Developer — 1:00

[Design Context](../activity2-architecture/06-DesignContext.md) tập hợp yêu cầu đã duyệt, quyết định A, thành phần, luồng, API/Event, dữ liệu/trạng thái, rủi ro và truy vết. **Đủ để lập kế hoạch và chuẩn bị kiểm thử; chưa đủ để tự suy các hợp đồng còn mở hoặc kết luận nghiệm thu.** Cần bổ sung AC US-01/02, contract rút khi có offer, T kỹ thuật, định danh đợt/thứ tự, tham chiếu lịch cũ, chứng minh báo bác sĩ và phục hồi sau commit. Human quyết định phân loại blocker và chuyển bước; hai nguồn mô phỏng không chứng minh sẵn sàng production.
