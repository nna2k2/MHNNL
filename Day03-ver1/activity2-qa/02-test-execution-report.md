# WB-3 · Activity 2 · Bước 2 — Test Execution Report

Căn cứ: WB-3 dòng 624–686, [QA Context đã duyệt](01-qa-context.md), [API quan sát tĩnh](../activity1-development/api-specification.md). Chỉ một luồng ghi danh hợp lệ T01, đánh giá ở hai lớp bằng chứng. Không tái hiện lỗ hổng, không reset.

## QA-T01-API — Pass

- **Mục tiêu:** Kiểm tra API nhận ghi danh và dùng owner từ ngữ cảnh xác thực (R01).
- **BR / điểm demo:** US-01/Q02–Q03, Blueprint M0; mục `waiting` thuộc bệnh nhân, đúng bác sĩ/ngày/khung giờ. Không phải AC chung US-01.
- **Dữ liệu / điều kiện:** Express thật trên loopback cổng động; driver giả lập tài khoản patient user 4 → hồ sơ 3, bác sĩ 7, ngày 2026-12-10 và 09:00–11:00. Ca chưa có lịch là phạm vi fixture, không phải hành vi service kiểm tra. Không gửi owner trong body. Chặn kết nối DB thật.
- **Mong đợi:** `POST /api/waitlist` trả 201 theo hành vi checkout; response và kho giả chỉ có mục `waiting` đúng owner 3 cùng dữ liệu trên; thao tác ngoài fixture làm test fail.
- **Thực tế:** **Pass** — 1 test, 1 pass, 0 fail, exit 0. `node --test Day03-ver1/activity2-qa/tests/t01-valid-registration.test.js` từ MedBook. [Test source](tests/t01-valid-registration.test.js). Chạy route, middleware, service và repository thật với query mock; không chạy SQL trên PostgreSQL. Không phát hiện defect trong ca chạy này.

## QA-T01-PG — Blocked

- **Mục tiêu:** Xác minh ghi–đọc thật và không tác động lịch/slot/offer (R02).
- **BR / điểm demo:** Cùng US-01/Q02–Q03, Blueprint M0 và điểm demo T01; bằng chứng phải đến từ DB thật, không chỉ response.
- **Dữ liệu / điều kiện:** PostgreSQL demo cô lập có đích kết nối được xác minh, schema dùng cho T01, tài khoản giả có user ID khác patient ID và chưa có lịch, bác sĩ seed và ngày/giờ hợp lệ. Không reset, không dùng DB dùng chung.
- **Mong đợi:** Sau ghi danh hợp lệ, đọc lại đúng mục `waiting` theo owner và dữ liệu nhu cầu; không tạo hoặc thay đổi lịch, slot hay offer.
- **Thực tế:** **Blocked** — điều kiện cô lập đã được Human yêu cầu, nhưng chưa có đích kết nối/fixture cụ thể được xác minh trong lượt này. Không kết nối, chạy SQL hoặc thay đổi DB. Không có kết quả defect runtime để ghi nhận; Blocked không phải Fail.

## Coverage, defects và checkpoint

**Tổng:** 1 Pass, 0 Fail, 1 Blocked. Đã xác minh owner đi qua HTTP auth với dữ liệu giả, cùng response và giới hạn thao tác mô phỏng. Chưa xác minh auth lookup, schema, FK, dữ liệu thật, persistence hoặc tính không tác động trên PostgreSQL. R03 lỗi đọc sau ghi là rủi ro đã biết, ngoài ca bình thường; không mở rộng kiểm thử. Không đổi mã ứng dụng.

**Human review:** Chờ xác nhận source, kết quả và đích DB demo cô lập trước khi chạy phần integration. Chưa thực hiện Bước 3.
