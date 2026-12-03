# MedBook — Business Rules và Clarification Log

## Hiện hành (WB2, trang 1–2)
- Mỗi lịch thuộc một bác sĩ; bệnh nhân không đặt trùng giờ; mỗi slot tối đa một lịch hoạt động.
- Chỉ đặt slot `available`; đã đặt trả 409. Đặt thành công: lịch và slot `booked`. Huỷ: lịch `cancelled` và slot `available`. Không mở slot còn lịch hoạt động.
- Bệnh nhân chỉ huỷ lịch của mình; nhân viên có thể huỷ mọi lịch và đổi lịch theo mô tả nghiệp vụ. Chỉ nhân viên xác nhận `booked` → `confirmed`; bác sĩ phải được thông báo. `cancelled` là trạng thái cuối.
- Chỉ có patient/staff; bác sĩ không đăng nhập.
- PostgreSQL: `patients`, `users`, `specializations`, `doctors`, `slots`, `appointments`. Partial unique index giới hạn một lịch hoạt động mỗi slot.

## API hiện có (prefix `/api`)
- Auth: GET `/demo-users`, POST `/demo-login`, GET `/me`.
- Bác sĩ/slot: GET `/specializations`, `/doctors`, `/doctors/:id/slots`, `/slots/available`; staff GET/POST `/slots`, PUT `/slots/:id`.
- Lịch: patient POST `/appointments`, GET `/my-appointments`; staff GET `/appointments`, POST `/appointments/:id/confirm`; patient/staff POST `/appointments/:id/cancel`.
- WB2 không liệt kê endpoint riêng cho đổi lịch hoặc danh sách chờ.

## Requirement Clarification Log — Activity 1, Bước 2

Nguồn: WB-2 tr. 6–7 và [Business Problem](01-BusinessProblem.md). Dòng Q1 mẫu trong PDF không phải quy tắc đã duyệt. Quyết định bản cũ không được kế thừa.

| ID | Thông tin còn thiếu | Câu hỏi cần làm rõ | Stakeholder | Câu trả lời / Quyết định | Status | Vì sao quan trọng |
|---|---|---|---|---|---|---|
| Q01 | Phạm vi | MVP xử lý nguồn slot trống nào? Dừng ở đề xuất hay cập nhật lịch? | Quản lý vận hành, staff | Human chốt cho workshop: xử lý slot trống do hủy lịch, đổi lịch bác sĩ và điều chỉnh kế hoạch khám; bao gồm cập nhật lịch sau phản hồi hợp lệ. | Answered | Chốt điểm đầu và cuối luồng. |
| Q02 | Vào/rời danh sách | Ai được vào, ai ghi danh hoặc rút, khi nào kết thúc mục chờ? Người đã có lịch tham gia được không? | Staff, đại diện bệnh nhân | Human chốt cho workshop: cả bệnh nhân chưa có lịch và bệnh nhân muốn đổi lịch đều được tham gia. Bệnh nhân tự ghi danh và rút mục của mình. Mục chờ kết thúc khi đặt hoặc đổi lịch thành công; từ chối hoặc hết hạn một đề xuất không tự kết thúc mục chờ. | Answered | Xác định tập ứng viên hợp lệ. |
| Q03 | Lựa chọn và đồng hạng | Tiêu chí phù hợp, thứ tự ưu tiên và cách phân định đồng hạng là gì? | Quản lý vận hành, staff, bác sĩ | Human chốt cho workshop: đúng bác sĩ, nằm trong khung giờ mong muốn và không trùng lịch đang hoạt động khác. Ưu tiên đăng ký trước; nếu cùng thời điểm, dùng thứ tự ghi nhận mục chờ. | Answered | Xác định kết quả lựa chọn và tính công bằng. |
| Q04 | Nhiều slot | Một người được cân nhắc bao nhiêu slot? Ai chọn và theo thứ tự nào? | Staff, đại diện bệnh nhân | Human chốt: tối đa một offer còn hiệu lực mỗi bệnh nhân; ưu tiên slot khám sớm nhất. | Answered | Tránh đề xuất mâu thuẫn. |
| Q05 | Quyền | Ai xem mục chờ, gửi đề xuất, ghi phản hồi và cập nhật lịch? Bác sĩ/Admin có trách nhiệm gì? | Quản lý vận hành, staff, bác sĩ, Admin | Human chốt: hệ thống gửi tự động; bệnh nhân xem và tự phản hồi offer của mình trong MedBook; staff xem danh sách để điều phối; không thêm quyền cho bác sĩ/Admin. | Answered | Phân biệt trách nhiệm và quyền hệ thống. |
| Q06 | Phản hồi | Chấp nhận/từ chối qua đâu? Ai được ghi nhận thay? Chấp nhận có đồng nghĩa đã đổi lịch không? | Staff, đại diện bệnh nhân | Human chốt: bệnh nhân tự phản hồi trong MedBook. Nếu chấp nhận hợp lệ và slot vẫn đặt được, hệ thống cập nhật lịch ngay ở trạng thái `booked`; staff xác nhận theo quy tắc hiện hành. | Answered | Phân biệt phản hồi với cập nhật lịch. |
| Q07 | Timeout | Hạn bao lâu, bắt đầu lúc nào? Hết hạn hoặc phản hồi muộn thì xử lý offer và mục chờ ra sao? | Quản lý vận hành, staff, đại diện bệnh nhân | Human chốt: 60 phút kể từ khi offer xuất hiện trong MedBook; giữ mục chờ, từ chối phản hồi muộn và xét người tiếp nếu slot còn trống. | Answered | Xác định hiệu lực và thời điểm xét người tiếp. |
| Q08 | Xung đột | Xử lý slot bị đặt, hai người cùng nhận hoặc trùng giờ ra sao? Lịch cũ còn hiệu lực đến lúc nào? | Staff, quản lý vận hành | Human chốt: không giữ slot; tối đa một offer hiệu lực mỗi slot. Nếu không đặt được slot mới, giữ nguyên lịch cũ; chỉ giải phóng lịch cũ khi đặt slot mới thành công. | Answered | Bảo vệ slot và lịch hiện có. |
| Q09 | Thông báo | Ai nhận gì, lúc nào và qua kênh nào? Hiện bác sĩ nhận thông báo ra sao? | Staff, bác sĩ, đại diện bệnh nhân | Offer chỉ trong MedBook; email/SMS ngoài MVP. Giữ nguyên nghĩa vụ thông báo bác sĩ khi xác nhận; kênh hiện hành còn mở. | Partially Answered | Xác định nghĩa vụ thông báo. |
| Q10 | Ngoại lệ | Nếu không có ứng viên, không liên hệ được hoặc lịch bác sĩ đổi sau xác nhận thì ai xử lý và kết quả là gì? | Staff, bác sĩ, quản lý vận hành | Từ chối: xét người tiếp nếu slot còn trống. Không có ứng viên: giữ slot available, staff điều phối khi cần. Các ngoại lệ còn lại mở. | Partially Answered | Tránh bỏ sót người chờ hoặc lịch đã xác nhận. |
| Q11 | Privacy/security | Dữ liệu nào được thu thập, chia sẻ, lưu bao lâu? Ai được truy cập? Có cần audit không? | Phụ trách dữ liệu/bảo mật, quản lý vận hành | Chưa có | Open | Giới hạn sử dụng dữ liệu bệnh nhân. |
| Q12 | Đo lường | Đo độ phù hợp, thời gian điều phối, sử dụng lịch và trải nghiệm bằng chỉ số nào? Baseline, kỳ đo và ngưỡng là gì? | Quản lý vận hành, staff, đại diện bệnh nhân | Chưa có | Open | Kiểm chứng giá trị nghiệp vụ. |

## Quyết định bổ sung của Human sau Bước 5

- **R-01 / Q01:** Giữ cả ba nguồn slot trong phạm vi. Workshop dùng luồng hủy lịch hiện có; mô phỏng nguồn đổi lịch bác sĩ và điều chỉnh kế hoạch khám. Mô phỏng không xác nhận tích hợp production.
- **R-02 / Q02–Q04, Q07, Q10:** Xét slot khám sớm nhất trước; nếu cùng giờ, theo thứ tự ghi nhận slot. Với từng slot, chọn ứng viên phù hợp theo FIFO và quy tắc đồng hạng Q03. Không mời lại cùng bệnh nhân cho cùng slot trong cùng đợt sau khi từ chối hoặc hết hạn; mục chờ vẫn được giữ.
- **R-03 / Q06–Q08:** Offer hết hiệu lực ngay tại T+60 phút, với T là lúc offer xuất hiện trong MedBook; offer cũng mất hiệu lực khi slot đã bị đặt. Phản hồi lặp không tạo giao dịch đặt/đổi lịch mới. Đổi lịch lỗi giữ nguyên lịch cũ và không tạo lịch mới.

**Human Checkpoint:** Đã duyệt chuyển sang User Stories với phần quyết định đã chốt. Q10 còn mở về đổi lịch bác sĩ sau xác nhận và xử lý khi không liên hệ được; Q09 còn mở về kênh thông báo hiện hành cho bác sĩ; Q11–Q12 còn mở. Không coi quyết định workshop là chính sách bệnh viện.
