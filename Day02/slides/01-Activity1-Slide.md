# Một slide — Activity 1: MedBook | Điều phối lịch khám và danh sách chờ

1. **Business Problem:** Có slot trống nhưng bệnh nhân vẫn chờ lâu; staff mất thời gian rà danh sách, gọi điện và cập nhật lịch thủ công. **Mục tiêu:** Tự xác định người phù hợp, đề xuất slot, giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch và cải thiện trải nghiệm. **Stakeholder:** Bệnh nhân, staff, bác sĩ, bệnh viện.
2. **Requirement Clarification:** (1) Nguồn slot nào, luồng dừng ở đâu? (2) Ai được vào/rút danh sách? (3) Chọn ai khi nhiều người cùng phù hợp? **Còn mở:** Kênh báo bác sĩ, ngoại lệ vận hành, dữ liệu/bảo mật và cách đo hiệu quả.
3. **Requirement Package:** **US-03** nhận offer trong MedBook; **US-04** tự phản hồi; **US-05** staff xem danh sách để điều phối. **AC-04-01:** Given bệnh nhân chưa có lịch cần thay thế, offer của mình còn hiệu lực, slot đặt được và không trùng giờ; When tự chấp nhận trong MedBook; Then lịch mới và slot thành `booked`, mục chờ kết thúc; lịch chưa tự xác nhận.
4. **Requirement Review:** **R-01** giữ ba nguồn, mô phỏng hai; **R-02** slot sớm nhất trước, cùng giờ theo thứ tự ghi nhận, rồi FIFO; **R-03** hết hạn tại T+60, slot đã đặt làm offer mất hiệu lực, phản hồi lặp không tạo giao dịch mới, đổi lịch lỗi giữ lịch cũ và không tạo lịch mới.
5. **Prioritized Backlog:** **Must:** US-01 ghi danh · US-02 rút mục chờ · US-03 nhận offer · US-04 phản hồi · US-05 xem danh sách để điều phối. **Human nâng US-05 từ Should lên Must** để demo vai trò staff.

## Ghi chú trình bày — 5 phút (không đưa lên slide)

### 0:00–0:50 — 1. Business Problem
Khi lịch thay đổi, có khung giờ bị bỏ trống trong khi bệnh nhân vẫn chờ khám. Nhân viên phải tự rà danh sách, liên hệ và cập nhật lịch. Hai khó khăn cần nhấn mạnh là bệnh nhân chờ lâu và staff mất thời gian điều phối. Bệnh viện muốn tự động tìm người phù hợp và đề xuất khung giờ để sử dụng lịch tốt hơn. Bác sĩ liên quan qua lịch làm việc và nghĩa vụ thông báo khi lịch được xác nhận, không có quyền mới.

### 0:50–1:50 — 2. Requirement Clarification
Ba câu hỏi đầu xác định khi nào luồng chạy, ai được xét và ai được ưu tiên. Với Q01, cả ba nguồn slot đều thuộc phạm vi và luồng bao gồm cập nhật lịch sau phản hồi hợp lệ. Với Q02, cả bệnh nhân chưa có lịch và người muốn đổi lịch đều tự ghi danh hoặc rút mục của mình. Mục chờ kết thúc khi đặt hoặc đổi lịch thành công; từ chối hay hết hạn không tự kết thúc mục chờ. Với Q03, chọn đúng bác sĩ, đúng khung giờ mong muốn, không trùng lịch đang hoạt động khác; FIFO, đồng hạng theo thứ tự ghi nhận mục chờ. Còn mở: kênh báo bác sĩ, xử lý khi không liên hệ được hoặc bác sĩ đổi lịch sau xác nhận, phạm vi dữ liệu/lưu giữ/audit và chỉ số đo hiệu quả.

### 1:50–2:50 — 3. Requirement Package
Ba story minh họa là nhận offer, phản hồi offer và staff xem danh sách chờ. Đọc AC-04-01 trên slide: nếu offer thuộc bệnh nhân, còn hiệu lực, slot đặt được và không trùng giờ, bệnh nhân chưa có lịch cần thay thế tự chấp nhận trong MedBook. Hệ thống cập nhật ngay lịch mới và slot thành `booked`, kết thúc mục chờ. Chấp nhận offer không đồng nghĩa xác nhận lịch: chỉ staff xác nhận theo quy tắc hiện hành; nghĩa vụ báo bác sĩ vẫn giữ. US-05 cho staff xem danh sách để điều phối, không cho gửi offer hay phản hồi thay bệnh nhân.

### 2:50–4:15 — 4. Requirement Review
R-01: Workshop dùng luồng hủy lịch hiện có; mô phỏng nguồn đổi lịch bác sĩ và điều chỉnh kế hoạch khám. Không loại nguồn nào và không coi mô phỏng là tích hợp production. R-02: Xét slot khám sớm nhất trước; nếu cùng giờ, theo thứ tự ghi nhận slot; với từng slot áp dụng FIFO. Sau từ chối hoặc hết hạn, không mời lại cùng người cho cùng slot trong cùng đợt, nhưng vẫn giữ mục chờ. R-03: T là lúc offer xuất hiện trong MedBook; hết hiệu lực ngay T+60 phút. Offer không giữ slot. Nếu slot đã được đặt, offer mất hiệu lực. Phản hồi lặp không tạo giao dịch mới. Đổi lịch lỗi giữ lịch cũ và không tạo lịch mới. Đây là các quyết định workshop đã chốt; không suy ra các câu hỏi khác đã đóng.

### 4:15–5:00 — 5. Prioritized Backlog
Human chốt toàn bộ US-01 đến US-05 là Must. Bốn story đầu bao phủ từ tự quản lý mục chờ đến nhận và phản hồi đề xuất. AI đề xuất US-05 là Should vì luồng tự động vẫn hoàn tất được nếu thiếu màn xem của staff. Human nâng lên Must vì demo cần cho thấy staff có thể xem danh sách và điều phối khi không có ứng viên phù hợp. Thay đổi mức ưu tiên không cấp thêm quyền. Kết thúc ở Activity 1.

Nguồn: `WB-2_1.pdf` tr. 11; [Business Problem](../activity1-requirements/01-BusinessProblem.md), [Business Rules](../activity1-requirements/02-BusinessRules.md), [User Stories](../activity1-requirements/03-UserStories.md), [Acceptance Criteria](../activity1-requirements/04-AcceptanceCriteria.md) (AC-04-01), [Requirement Review](../activity1-requirements/05-RequirementReview.md), [Prioritized Backlog](../activity1-requirements/06-PrioritizedBacklog.md).
