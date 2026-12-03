# Activity 1 — Bước 3: User Story Backlog

Nguồn: [Business Problem](01-BusinessProblem.md), [Business Rules](02-BusinessRules.md) (Clarification Log Q01–Q12) và `WB-2_1.pdf`, tr. 7–8. Backlog MVP chỉ dựa trên quyết định workshop đã ghi nhận; không kế thừa bản cũ. Mã Q trong bảng phân biệt căn cứ đã chốt với phần còn mở. Human đã duyệt backlog và chọn US-03/04/05 cho Bước 4.

## Patient

| ID | Actor | User Story (Là/Tôi muốn/Để) | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-01 | Patient | **Là** bệnh nhân, **tôi muốn** tự ghi danh chờ khám cho bác sĩ và khung giờ mong muốn, dù chưa có lịch hoặc đang muốn đổi lịch, **để** được xét khi có slot phù hợp. | Cho cả hai nhóm bệnh nhân cơ hội được khám vào khung giờ phù hợp. | Q02–Q03 đã chốt; Q11 mở về dữ liệu được thu thập và thời hạn lưu. |
| US-02 | Patient | **Là** bệnh nhân, **tôi muốn** tự rút mục chờ của mình, **để** không còn được xét khi tôi không cần lịch đó nữa. | Tránh điều phối cho nhu cầu đã thay đổi. | Q02 đã chốt; Q11 mở về lưu dữ liệu sau khi rút. |
| US-03 | Patient | **Là** bệnh nhân đang chờ, **tôi muốn** nhận và xem đề xuất khung giờ khám của mình trong MedBook, **để** biết khi nào có cơ hội đặt hoặc đổi lịch phù hợp. | Tận dụng slot trống mà không phụ thuộc vào việc nhân viên gọi từng người. | Q01, Q03–Q05, Q07–Q08 đã chốt; Q09 đã chốt kênh offer trong MedBook, không gồm email/SMS; Q11 mở về dữ liệu được hiển thị. |
| US-04 | Patient | **Là** bệnh nhân đã nhận đề xuất, **tôi muốn** tự chấp nhận hoặc từ chối đề xuất của mình trong MedBook, **để** quyết định có nhận khung giờ đó hay không. | Có thể đặt hoặc đổi lịch khi chấp nhận hợp lệ và slot vẫn đặt được, không mất lịch cũ nếu không đặt được slot mới. | Q01–Q02, Q05–Q08 đã chốt: hạn 60 phút kể từ khi offer xuất hiện; lịch mới thành `booked` nếu thành công; từ chối/hết hạn không tự kết thúc mục chờ. Q10 đã chốt xét người tiếp nếu từ chối và slot còn trống; các ngoại lệ chưa chốt không được suy diễn. |

## Doctor

Không có story MVP mới. Bác sĩ không đăng nhập và không được thêm quyền (Q05). Giữ nghĩa vụ hiện hành: bác sĩ được thông báo khi nhân viên xác nhận lịch; kênh thông báo hiện hành còn mở (Q09).

## Medical Staff

| ID | Actor | User Story (Là/Tôi muốn/Để) | Business Value | Assumption/Open Question |
|---|---|---|---|---|
| US-05 | Medical Staff | **Là** nhân viên y tế, **tôi muốn** xem danh sách chờ, **để** điều phối khi cần, kể cả khi còn slot trống nhưng không có ứng viên phù hợp. | Giúp nhân viên nhận biết nhu cầu chờ cần theo dõi khi luồng tự động không tìm được người phù hợp. | Q01, Q05 đã chốt; Q10 đã chốt giữ slot `available` khi không có ứng viên, còn mở về không liên hệ được và đổi lịch bác sĩ sau xác nhận; Q11 mở về phạm vi dữ liệu staff được xem. Không thêm quyền gửi offer hoặc phản hồi thay bệnh nhân. |

## System Administrator

Không có story MVP mới. Admin là actor trong bối cảnh, không phải role đăng nhập hiện có; Q05 không bổ sung quyền.

## Đề cử 3 story cho Bước 4

1. **US-03 — Nhận offer:** Làm rõ khả năng bệnh nhân nhận và xem đề xuất trong MedBook.
2. **US-04 — Phản hồi offer:** Bao phủ quyết định của bệnh nhân và kết quả đặt/đổi lịch theo các quy tắc đã chốt.
3. **US-05 — Điều phối danh sách chờ:** Bao phủ vai trò vận hành của staff khi cần điều phối, không mở thêm quyền.

Q12 còn mở về cách đo Business Value ở cấp MVP; không đặt chỉ tiêu hoặc đưa thành điều kiện story. Human đã duyệt backlog và bộ Acceptance Criteria cho US-03/04/05.
