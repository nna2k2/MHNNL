# T10a — API fixture quan sát từ source và test

Chỉ app workshop [02-t10a-workshop.js](02-t10a-workshop.js), không mount vào server chính. Không phải API waitlist nghiệp vụ hay Frozen Spec WB-3.

- **Request:** `GET /workshop/t10a/staff-read`; không dùng body hay query. Header `X-Demo-User-Id`: `1` là staff giả, `2` là patient giả. Đây không phải credentials thật.
- **200 staff:** JSON có `data` từ tầng đọc; mặc định là `{"data":["workshop-only-fixture"]}` theo source; `Cache-Control: no-store`. Test xác nhận payload từ stub, không chạy reader mặc định.
- **403 patient:** JSON `{"error":"Không đủ quyền"}`, không gọi tầng đọc.
- **401 thiếu hoặc không khớp danh tính:** JSON `{"error":"Tài khoản demo không hợp lệ"}`, không gọi tầng đọc. Đã kiểm ca thiếu header; ca không khớp chỉ đối chiếu source.
- **500 lỗi đọc:** JSON lỗi chung `{"error":"Lỗi máy chủ"}` theo source; chưa chạy ca này.

[Unit report](03-unit-test-report.md) và [review](04-review-report.md) phân biệt bằng chứng chạy với đọc mã. Q11 vẫn Open; không suy schema/DTO thật từ fixture.
