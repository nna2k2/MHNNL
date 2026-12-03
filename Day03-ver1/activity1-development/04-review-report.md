# WB-3 · Activity 1 · Bước 4 — Review Report

**Phạm vi:** Review tĩnh chất lượng mã T01, luồng ghi danh bình thường API–lưu trữ và unit test. Căn cứ: WB-3 dòng 401–474, [context và điểm demo đã duyệt](01-development-context.md), [mã reuse](02-coding-log.md), [unit evidence đã duyệt](03-unit-test-report.md), US-01/Q02–Q03 và Blueprint M0 của Day02. Không sửa mã/test, không tái hiện lỗ hổng, không dùng Day03 cũ. Không phát hiện Critical trong phạm vi rà tĩnh.

## Findings

### R01 — Major · Quyền sở hữu ở API chưa có bằng chứng thực thi
- **Vị trí:** `src/routes/waitlist.routes.js:8–22`; `src/middleware/demoAuth.js:3–9`; `src/repositories/userRepository.js:3–11`; `tests/t01-registration.test.js` trong thư mục activity, dòng 30–37.
- **Tác động:** Mã tĩnh lấy `req.user.patientId`, qua guard patient, phù hợp Q02; test gọi thẳng service với patient ID đã cấp. Nếu wiring auth/route thay đổi hoặc lẫn ID tài khoản và hồ sơ, test hiện tại không phát hiện. Đây là khoảng trống kiểm chứng, không phải kết luận sai quyền.
- **Khuyến nghị:** Human xác nhận bổ sung bằng chứng quan sát ở ranh giới API cho ca bình thường, dùng fixture patient có user ID khác patient ID; giữ test service với phạm vi hiện tại. Không thay auth hoặc chốt contract mới.

### R02 — Major · Mock không chứng minh ghi và đọc lại trên PostgreSQL
- **Vị trí:** `src/repositories/waitlistRepository.js:3–30,67–80`; `src/db/migrate.js:57–68`; `tests/t01-registration.test.js` trong thư mục activity, dòng 7–29,36–37.
- **Tác động:** Mock tự tạo entry dựa trên tham số và literal trạng thái; không chạy SQL, FK, ép kiểu hoặc projection thật. Test có thể pass dù schema triển khai hoặc kết quả đọc lại không phù hợp. Hai assertion so response và trạng thái giả vẫn hữu ích cho dữ liệu truyền và giới hạn đường ghi giả lập.
- **Khuyến nghị:** Giữ mock là bằng chứng logic; cần Human xác nhận yêu cầu kiểm chứng demo trên DB cô lập ở bước thích hợp, quan sát mục `waiting` và không đổi lịch/slot/offer. Không coi mã tĩnh hoặc mock là bằng chứng runtime.

### R03 — Minor · Biên INSERT/đọc lại có thể báo kết quả không rõ
- **Vị trí:** `src/repositories/waitlistRepository.js:67–80`; `src/routes/waitlist.routes.js:17–20`.
- **Tác động:** INSERT và đọc lại là hai query riêng. Nếu ghi thành công nhưng đọc lại lỗi, client có thể nhận lỗi dù mục đã được ghi; nếu đọc trả `null`, route hiện vẫn trả 201. Không thấy lỗi trong ca bình thường đã duyệt; đây là rủi ro độ tin cậy ngoài bằng chứng hiện có.
- **Khuyến nghị:** Ghi nhận để Human cân nhắc hoãn. Chỉ cân nhắc bảo đảm tính nhất quán ghi/đọc lại khi có yêu cầu lỗi được duyệt; không tự đặt idempotency, lỗi HTTP hoặc sửa repository trong bước này.

## Bốn câu hỏi Human Review của WB-3

1. **Phát hiện giá trị nhất?** R01 và R02: test xanh ở service không chứng minh owner do HTTP auth xác định hoặc PostgreSQL lưu đúng. Qua rà tĩnh, wiring hiện có phù hợp T01 và đường ghi không gọi nghiệp vụ lịch/offer; không thấy vi phạm điểm demo trên đường bình thường, chưa khẳng định demo đạt.
2. **Đề xuất nào không phù hợp, vì sao?** Không nên thay auth, mở rộng test lỗi/role ngoài ca đã duyệt, thêm quy tắc trùng mục, chuẩn hóa API contract hoặc đổi schema để đáp ứng review này. R03 không cần ép sửa cho ca bình thường nếu Human chấp nhận rủi ro đã ghi nhận.
3. **Human cần quyết định gì?** Chấp nhận/điều chỉnh/hoãn R01–R03; xác định bằng chứng HTTP/DB nào là điều kiện trước bàn giao và ai kiểm chứng; xác nhận phiên bản code/test cuối. Tất cả quyết định Bước 4 đang chờ. Phê duyệt Bước 3 chỉ là cho phép review.
4. **Sẵn sàng bàn giao QA chưa?** Chưa xác nhận. Code/test hợp lý làm đầu vào review cho slice hẹp; bằng chứng chưa đủ để tuyên bố demo hoặc persistence thật đạt, chưa có quyết định Human. Không thực hiện Quality Gate hay Activity 2.

## Trạng thái xử lý và kiểm thử

- **Đã xử lý:** ghi phê duyệt Bước 3; chưa xử lý issue mã/test.
- **Chưa xử lý:** R01–R03, chờ Human quyết định; rủi ro còn lại: wiring HTTP/auth, schema và persistence thật, lỗi sau khi ghi.
- **Kết quả test:** kế thừa Bước 3, 1 pass / 0 fail với mock chặn DB. Không chạy lại trong Bước 4: không có thay đổi mã/test. Không có bằng chứng kết nối DB, demo đầu-cuối hoặc chạy regression trong bước này.

**Checkpoint — Human đã quyết định Bước 4:** Chấp nhận rủi ro cho mục đích bàn giao QA; chuyển R01 (HTTP/owner) và R02 (PostgreSQL) sang QA để kiểm chứng; giữ R03 (lỗi sau ghi) là rủi ro đã biết, không sửa. Không đổi mã/test và không coi finding đã được kiểm chứng hoặc khắc phục. Các câu hỏi trên phản ánh thời điểm review. Quyết định cuối ở [Quality Gate Bước 5](05-development-handoff.md) vẫn chờ Human; chưa bắt đầu Activity 2.
