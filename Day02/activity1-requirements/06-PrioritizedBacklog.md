# Activity 1 — Bước 6: Prioritized Backlog

Nguồn: `WB-2_1.pdf` tr. 10–11, backlog đã duyệt và quyết định workshop R-01–R-03. MoSCoW dưới đây là đề xuất của AI cho MVP workshop, không phải quyết định cuối cùng hoặc xác nhận sẵn sàng production.

| User Story | AI đề xuất | Human quyết định | Lý do |
|---|---|---|---|
| US-01 | Must | Must | Ghi danh tạo tập ứng viên cho US-03; thiếu story này, luồng tự phục vụ không bắt đầu được. Repo có route ghi danh để đánh giá tái sử dụng, chưa xác nhận đáp ứng toàn bộ yêu cầu. |
| US-02 | Must | Must | Rút mục chờ là quyền đã chốt ở Q02, giúp bệnh nhân ngừng được xét khi nhu cầu thay đổi. Chưa thấy route rút trong router đã rà; cần tính thêm công và giữ mở cách xử lý offer đang hiệu lực khi rút (R-04). |
| US-03 | Must | Must | Nhận offer là cầu nối từ slot trống đến phản hồi US-04. Có route đọc offer; cần kiểm chứng điều phối theo R-02. Giữ ba nguồn, trong đó hai nguồn mô phỏng theo R-01. |
| US-04 | Must | Must | Phản hồi hợp lệ biến offer thành lịch `booked`; thiếu story này không đạt mục tiêu lấp slot. Có route phản hồi, nhưng độ phức tạp cao hơn do hết hạn, xung đột, phản hồi lặp và bảo toàn lịch cũ. |
| US-05 | Should | Must | Staff xem danh sách để điều phối, nhất là khi không có ứng viên phù hợp. Có route đọc danh sách cho staff; phạm vi dữ liệu còn mở ở Q11. Không phải điều kiện để luồng offer tự động hoàn tất. |

**Quyết định cuối của Human:** US-01–05 đều **Must** cho MVP workshop. Human nâng **US-05 từ Should lên Must** để demo staff xem danh sách chờ và điều phối khi hệ thống không tìm được ứng viên phù hợp. Cột AI đề xuất giữ nguyên để truy vết; thay đổi ưu tiên không cấp thêm quyền.
