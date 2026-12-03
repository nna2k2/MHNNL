# Activity 1 — Bước 1: Build Business Context

Nguồn: `WB-2_1.pdf`, tr. 1–5. Trạng thái: **Human đã duyệt Business Context (Bước 1)**. Không dùng quyết định từ bản làm cũ làm căn cứ.

## Business Context

- Luồng hiện tại: bệnh nhân tìm bác sĩ → chọn ngày/slot → đặt lịch → hệ thống kiểm tra → nhân viên xác nhận → thông báo. Khi có slot trống, nhân viên rà danh sách chờ, so sánh ứng viên, liên hệ từng người, xử lý phản hồi và cập nhật lịch thủ công. (tr. 1–3)
- Case study mô tả đổi lịch và thông báo trong nghiệp vụ, nhưng danh mục API không liệt kê endpoint riêng cho đổi lịch, danh sách chờ hay thông báo. **Cần xác nhận** các bước hiện chạy ở đâu và bằng công cụ nào. (tr. 1–2)
- **Cần xác nhận:** cách đăng ký/rời danh sách chờ, tiêu chí phù hợp, người quyết định đổi lịch, cách nhận phản hồi và cách đo kết quả. Đây không phải Business Rules đã chốt.

## Business Problem Canvas

### 1. Business Problem
Hủy lịch, thay đổi lịch làm việc của bác sĩ hoặc điều chỉnh kế hoạch khám có thể tạo slot trống trong khi bệnh nhân vẫn chờ. Điều phối thủ công làm slot dễ bị bỏ trống. (tr. 2–3)

### 2. Pain Points
Bệnh nhân chờ lâu dù còn slot. Nhân viên mất thời gian rà soát, gọi điện và cập nhật lịch; dễ sai khi điều phối. **Cần xác nhận** khó khăn cụ thể của bác sĩ và Admin. (tr. 1–3)

### 3. Business Goal
Tự động xác định bệnh nhân phù hợp và đề xuất khung giờ phù hợp; giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch khám và cải thiện trải nghiệm bệnh nhân. (tr. 3)

### 4. Stakeholders
Bệnh nhân, nhân viên y tế, bác sĩ và bệnh viện. Admin xuất hiện trong danh sách actor, nhưng hệ thống chỉ có hai role `patient` và `staff`; bác sĩ là dữ liệu, không đăng nhập. **Cần xác nhận** trách nhiệm Admin và người phê duyệt nghiệp vụ. (tr. 1–3)

### 5. Expected Value
Bệnh nhân có cơ hội khám sớm hơn; nhân viên giảm công điều phối thủ công; bệnh viện tận dụng slot trống tốt hơn. Đây là giá trị kỳ vọng, chưa phải kết quả đã đo. (tr. 2–3)

### 6. In Scope
Quản lý danh sách chờ và điều phối lại lịch khi có slot trống; trọng tâm là tìm bệnh nhân phù hợp và đề xuất khung giờ phù hợp. **Cần xác nhận** phiên bản đầu xử lý nguồn slot trống nào, và dừng ở đề xuất hay bao gồm cập nhật lịch. (tr. 2–3)

### 7. Out of Scope
**Cần xác nhận.** Case study không chốt nội dung loại trừ khỏi phiên bản đầu. Chưa thể coi slot trống do đổi lịch bác sĩ hoặc điều chỉnh kế hoạch khám là ngoài phạm vi. (tr. 2–5)

### 8. Constraints
Mỗi lịch thuộc một bác sĩ; bệnh nhân không được có hai lịch trùng giờ; mỗi slot tối đa một lịch đang hoạt động; chỉ đặt slot `available`, slot đã đặt bị từ chối (`409`). Đặt thành công chuyển lịch và slot sang `booked`; hủy chuyển lịch sang `cancelled` và trả slot về `available`. Không mở slot còn lịch hoạt động. Bệnh nhân chỉ hủy lịch của mình; nhân viên có thể hủy lịch bất kỳ và là bên duy nhất được xác nhận lịch `booked`; lịch `cancelled` là trạng thái cuối. Lịch đã xác nhận phải thông báo cho bác sĩ. **Cần xác nhận** quyền và trách nhiệm trong luồng mới. (tr. 1–2)

### 9. Success Criteria
Xác định và đề xuất được bệnh nhân–khung giờ phù hợp; giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch khám, cải thiện trải nghiệm bệnh nhân. **Cần xác nhận** cách đo mức độ phù hợp và trải nghiệm, công thức, baseline, kỳ đo và ngưỡng mục tiêu. (tr. 3, 5)

## Human Checkpoint

Xác nhận bối cảnh phản ánh đúng bài toán; bổ sung nghiệp vụ bị bỏ sót; ghi nhận giả định cần hỏi stakeholder; quyết định có thể chuyển sang Requirement Clarification hay chưa. Không cần chốt các quy tắc còn mở tại bước này.
