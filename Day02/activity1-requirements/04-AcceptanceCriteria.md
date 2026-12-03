# Activity 1 — Bước 4: Acceptance Criteria

Nguồn: `WB-2_1.pdf` tr. 8–9, [Business Rules](02-BusinessRules.md) (Q01–Q12 và **BR hiện hành**), [User Stories](03-UserStories.md) (US-03/04/05 đã duyệt). Các mục **Open Question** không phải tiêu chí pass/fail đã chốt.

## User Story ID: US-03 — Nhận và xem offer

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-03-01 | Happy Path — ba nguồn slot | Có một bệnh nhân trong danh sách chờ, chưa có offer hiệu lực; slot đúng bác sĩ, nằm trong khung giờ mong muốn và không trùng lịch đang hoạt động khác của bệnh nhân. | Slot trở thành `available` do hủy lịch, đổi lịch làm việc của bác sĩ hoặc điều chỉnh kế hoạch khám; chạy riêng từng nguồn. | Hệ thống tự gửi offer cho bệnh nhân; bệnh nhân thấy offer của mình trong MedBook. Không gửi offer qua email/SMS trong MVP. (Q01, Q03–Q05, Q09) |
| AC-03-02 | Alternative — FIFO và đồng hạng | Một slot có nhiều ứng viên đủ điều kiện, chưa có offer hiệu lực. | Hệ thống chọn người nhận offer đầu tiên. | Ưu tiên người đăng ký trước; nếu cùng thời điểm, ưu tiên theo thứ tự ghi nhận mục chờ. Kiểm thử riêng hai trường hợp. (Q03–Q05, Q08) |
| AC-03-03 | Alternative — nhiều slot | Một ứng viên chưa có offer hiệu lực; nhiều slot cùng khả dụng, đều phù hợp và có giờ khám khác nhau. | Hệ thống chọn slot để đề xuất cho ứng viên. | Bệnh nhân nhận offer cho slot khám sớm nhất; tối đa một offer có hiệu lực cho bệnh nhân và tối đa một offer có hiệu lực cho mỗi slot. (Q04, Q08) |
| AC-03-04 | Exception — không có ứng viên phù hợp | Có slot `available`; mục chờ không khớp bác sĩ, ngoài khung giờ mong muốn hoặc trùng lịch đang hoạt động khác; không có ứng viên phù hợp nào khác. | Hệ thống xét ứng viên cho slot; kiểm thử riêng từng lý do không phù hợp. | Không gửi offer cho ứng viên không phù hợp; slot vẫn `available`. (Q03, Q10) |
| AC-03-05 | Slot không khả dụng — không giữ slot | Offer đang hiệu lực và slot vẫn `available`. | Một giao dịch đặt lịch hợp lệ khác đặt slot trước khi người nhận chấp nhận offer. | Giao dịch không bị chặn chỉ vì có offer; lịch và slot chuyển sang `booked` khi đặt thành công. Kết quả chấp nhận sau đó theo AC-04-07. (Q08, BR hiện hành) |
| AC-03-06 | Quyền — xem offer | Offer thuộc về bệnh nhân A. | Bệnh nhân B yêu cầu xem offer đó. | B không xem được offer của A. Phạm vi trường dữ liệu được hiển thị còn mở. (Q05, Q11) |

## User Story ID: US-04 — Phản hồi offer

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-04-01 | Happy Path — đặt lịch mới | Bệnh nhân chưa có lịch cần thay thế, có offer của mình còn hiệu lực; slot vẫn đặt được và không trùng giờ. | Bệnh nhân tự chấp nhận trong MedBook. | Hệ thống cập nhật ngay lịch mới và slot sang `booked`, không tự xác nhận lịch; mục chờ kết thúc. (Q01–Q02, Q05–Q06, BR hiện hành) |
| AC-04-02 | Alternative — đổi lịch thành công | Bệnh nhân có lịch cũ đang hoạt động và offer của mình còn hiệu lực; slot mới đặt được, không trùng lịch đang hoạt động khác. | Bệnh nhân tự chấp nhận và đặt slot mới thành công. | Lịch mới và slot mới là `booked`; mục chờ kết thúc. Chỉ sau khi đặt slot mới thành công mới hủy lịch cũ (`cancelled`) và trả slot cũ về `available`. (Q02, Q06, Q08, BR hiện hành) |
| AC-04-03 | Alternative — staff xác nhận | Lịch tạo từ offer đang `booked`. | Nhân viên xác nhận theo luồng hiện hành. | Lịch chuyển `confirmed`; bác sĩ được thông báo. Chỉ staff có quyền xác nhận; kênh thông báo là **Open Question Q09**. (Q06, Q09, BR hiện hành) |
| AC-04-04 | Exception — xung đột giờ | Sau khi nhận offer, bệnh nhân có lịch đang hoạt động khác trùng giờ slot được đề xuất. | Bệnh nhân chấp nhận offer trong thời hạn. | Không tạo lịch trùng giờ. Nếu đây là ca đổi lịch, giữ nguyên lịch cũ. (Q03, Q08, BR hiện hành) |
| AC-04-05 | Từ chối | Bệnh nhân có offer của mình còn hiệu lực. | Bệnh nhân tự từ chối trong MedBook. | Không đặt hoặc đổi lịch từ phản hồi đó; không tự kết thúc mục chờ. Nếu slot còn trống, hệ thống xét người tiếp theo quy tắc chọn ứng viên. (Q02–Q03, Q05–Q06, Q10) |
| AC-04-06 | Timeout — không phản hồi / phản hồi muộn | Offer xuất hiện trong MedBook tại thời điểm T; bệnh nhân không phản hồi trong thời hạn. | Đến T+60 phút kể từ T hoặc muộn hơn; kiểm thử riêng không phản hồi và gửi phản hồi tại/sau mốc này (R-03). | Offer hết hiệu lực; giữ mục chờ; nếu slot còn trống thì xét người tiếp. Từ chối phản hồi muộn, không cập nhật lịch từ phản hồi đó. (Q02, Q07) |
| AC-04-07 | Slot không khả dụng | Slot của offer đã được đặt trước khi bệnh nhân chấp nhận, dù thời hạn 60 phút chưa qua. | Bệnh nhân chấp nhận offer trong MedBook. | Không đặt thêm lịch vào slot. Nếu bệnh nhân đang đổi lịch, giữ nguyên lịch cũ và không giải phóng slot cũ. (Q06, Q08, BR hiện hành) |
| AC-04-08 | Quyền — phản hồi hoặc xác nhận trái quyền | Offer thuộc bệnh nhân A; lịch tạo từ offer, nếu đã đặt thành công, đang `booked`. | Bệnh nhân B hoặc staff cố phản hồi thay A; kiểm thử riêng bệnh nhân cố xác nhận lịch `booked`. | Không ghi nhận phản hồi thay hoặc cập nhật lịch từ phản hồi đó; bệnh nhân không chuyển lịch sang `confirmed`. (Q05–Q06, BR hiện hành) |

## User Story ID: US-05 — Xem danh sách chờ để điều phối

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-05-01 | Happy Path — xem danh sách chờ | Staff đã đăng nhập và có mục chờ đang hoạt động. | Staff mở danh sách chờ. | Staff xem được danh sách để điều phối; chi tiết trường dữ liệu được xem là **Open Question Q11**. (Q05) |
| AC-05-02 | Alternative — còn slot nhưng không có ứng viên phù hợp | Có slot `available` nhưng không có ứng viên phù hợp cho slot đó. | Không tìm được ứng viên và staff mở danh sách chờ để điều phối khi cần. | Slot vẫn `available`; staff vẫn xem được danh sách chờ. Không suy ra thao tác điều phối mới ngoài quyền xem đã chốt. (Q05, Q10) |
| AC-05-03 | Exception — truy cập trái quyền | Người dùng có role `patient`, không phải `staff`. | Người dùng yêu cầu mở danh sách chờ dành cho staff. | Không hiển thị danh sách điều phối của staff. Doctor/Admin không được cấp quyền mới. (Q05, BR hiện hành; Q11 còn mở về chi tiết phạm vi dữ liệu) |

Từ chối, timeout và slot không còn khả dụng khi chấp nhận thuộc luồng offer US-03/04, không phải tình huống bắt buộc của US-05.

## Open Questions cần Human xác nhận

- **Q08 — Hiển thị:** Offer mất hiệu lực khi slot bị đặt (R-03); cách hiển thị offer mất hiệu lực và hợp đồng lỗi API phản hồi chưa chốt.
- **Q09 — Kênh thông báo bác sĩ:** Kênh hiện hành nào được dùng sau khi staff xác nhận? Nghĩa vụ thông báo đã chốt.
- **Q10 — Ngoại lệ còn mở:** Ai xử lý và kết quả nghiệp vụ là gì nếu không liên hệ được hoặc bác sĩ đổi lịch sau khi lịch hẹn đã xác nhận? Ba nguồn slot đã chốt không hàm ý quy trình xử lý lịch đã xác nhận.
- **Q11 — Dữ liệu sai và bảo mật:** Trường nào được thu thập, hiển thị và kiểm tra hợp lệ? Với dữ liệu thiếu/sai định dạng, kết quả hoặc thông báo mong muốn là gì? Quyền phản hồi/xem đã chốt được kiểm thử ở trên; chưa chốt lưu giữ và audit.
- **Q12 — Đo lường:** Chưa chốt chỉ số, baseline, kỳ đo hoặc ngưỡng; không dùng làm điều kiện pass/fail cho ba story.

## Tiêu chí bổ sung và hiệu chỉnh sau quyết định R-01–R-03

Các tiêu chí dưới đây làm rõ các dòng AC liên quan; không thay đổi phần khác.

### User Story ID: US-03

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-03-07 | Ba nguồn trong workshop | Dữ liệu phù hợp như AC-03-01. | Kích hoạt hủy lịch theo luồng hiện có; chạy riêng hai nguồn mô phỏng: đổi lịch bác sĩ và điều chỉnh kế hoạch khám. | Cả ba lần đều đạt AC-03-01; hai lần mô phỏng không xác nhận tích hợp production. (R-01/Q01) |
| AC-03-08 | Nhiều slot và ứng viên | Nhiều slot có giờ khác nhau hoặc cùng giờ, nhiều ứng viên phù hợp. | Điều phối xét các slot. | Xét giờ khám sớm nhất trước; cùng giờ theo thứ tự ghi nhận slot; với từng slot chọn theo FIFO, đồng hạng theo thứ tự ghi nhận mục chờ. (R-02/Q03–Q04) |

### User Story ID: US-04

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| AC-04-09 | Từ chối / timeout — không mời lại | Bệnh nhân A từ chối hoặc để hết hạn; slot vẫn trống trong cùng đợt và có ứng viên tiếp theo phù hợp. | Hệ thống xét tiếp cho slot. | Không mời lại A cho cùng slot trong cùng đợt; xét ứng viên tiếp theo và giữ mục chờ của A. (R-02/Q02/Q07/Q10) |
| AC-04-10 | Timeout — đúng mốc | Offer xuất hiện trong MedBook tại T, chưa được phản hồi. | Đến đúng T+60 phút hoặc bệnh nhân gửi phản hồi đúng mốc đó. | Offer hết hiệu lực ngay tại mốc; phản hồi tại mốc không cập nhật lịch; giữ mục chờ và xét người tiếp nếu slot còn trống. (R-03/Q07) |
| AC-04-11 | Slot bị đặt | Offer còn hiệu lực; slot không được giữ cho offer. | Slot được đặt thành công trước khi bệnh nhân chấp nhận. | Offer mất hiệu lực ngay khi slot đã bị đặt; không đặt thêm lịch từ offer; giữ lịch cũ nếu đang đổi lịch. (R-03/Q08) |
| AC-04-12 | Phản hồi lặp | Một phản hồi cho offer đã được xử lý. | Bệnh nhân gửi lại cùng phản hồi. | Không tạo giao dịch đặt/đổi lịch mới. (R-03/Q06–Q08) |
| AC-04-13 | Đổi lịch lỗi | Có lịch cũ đang hoạt động và bệnh nhân chấp nhận offer đổi lịch hợp lệ. | Thao tác đổi lịch gặp lỗi. | Giữ nguyên lịch cũ, không giải phóng slot cũ, không tạo lịch mới. (R-03/Q08) |

**Human Checkpoint:** Human đã duyệt bộ AC Bước 4; phần bổ sung trên truy vết quyết định R-01–R-03. Không chốt thêm Open Question.
