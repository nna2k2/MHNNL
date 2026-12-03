# WB-3 · Activity 1 · Bước 3 — Unit Test Report

**Căn cứ:** WB-3 dòng 355–400, [Development Context đã duyệt](01-development-context.md), [Coding Log đã duyệt reuse](02-coding-log.md). Chỉ luồng ghi danh bình thường T01. Test: [`tests/t01-registration.test.js`](tests/t01-registration.test.js).

## UT-T01-01 — Ghi danh thành công

- **Scenario:** Service nhận ID bệnh nhân demo từ caller, bác sĩ tồn tại, một ngày và khung giờ hợp lệ. Bệnh nhân chưa có lịch là điều kiện fixture, không phải điều kiện kiểm tra của service.
- **BR/điểm demo:** US-01/Q02–Q03 và Blueprint M0; điểm demo T01 đã duyệt, không phải AC chung của US-01.
- **Expected:** Trả và ghi đúng một mục `waiting` thuộc bệnh nhân đã cấp, đúng bác sĩ/ngày/khung giờ; không ghi lịch, slot hoặc offer.
- **Mock:** `pg.Pool.prototype.query` giả lập tra bác sĩ, ghi và đọc lại mục chờ trong bộ nhớ, từ chối thao tác ngoài fixture. `Pool.prototype.connect` chặn kết nối thật. Dùng service và repository checkout; không mở server.
- **Actual:** PASS trên Node v22.12.0: 1 test, 1 pass, 0 fail. Lệnh: `node --test "Day03-ver1/activity1-development/tests/t01-registration.test.js"` từ thư mục MedBook. Lần thử đầu dùng module mock thử nghiệm không chặn được import CommonJS và kết nối PostgreSQL bị từ chối; không có phiên DB thành công hoặc thay đổi dữ liệu. Đã thay mock bằng chặn tại driver; lần chạy cuối không kết nối DB.

## Coverage và khoảng trống

- Kiểm dữ liệu trả về, trạng thái giả lập lưu và giới hạn ghi của luồng thành công. Mock phụ thuộc hình dạng truy vấn SQL; không chứng minh SQL chạy được trên PostgreSQL, FK/schema thật hoặc persistence thật.
- Không kiểm HTTP route/middleware, nguồn owner từ auth, role guard, fixture thật chưa có lịch, hoặc demo đầu-cuối. Không kiểm lỗi, hành vi ngoài T01, hoặc tái hiện lỗ hổng. Không chạy full suite, migration hay DB reset; không sửa app.

**Human Checkpoint:** Human đã duyệt Bước 3 và cho phép review Bước 4. Phê duyệt không xác nhận HTTP/auth, PostgreSQL hay demo đầu-cuối đã được kiểm chứng. Xem [Review Report](04-review-report.md).
