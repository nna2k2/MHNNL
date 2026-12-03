# WB-3 · Activity 2 · Bước 02 — Test Execution Report WL-01

## 1. Phạm vi và môi trường

Theo WB-3_4.pdf offset 624–685; [QA Context đã duyệt](01-qa-context.md) và [hợp đồng API](../activity1-development/05-api-specification.md). API + integration qua Express main app và PostgreSQL 16 tạm, chỉ loopback, DB mới `medbook_qa_wl01`, migration và seed tổng hợp. Không mock DB, không sửa app. [Test source](tests/wl01-api.test.js). Từ repo root, khai báo `WL01_QA_SYNTHETIC=1` và `DATABASE_URL` trỏ đúng DB tổng hợp mới trên `127.0.0.1`, rồi chạy `node --test Day03_ver3/activity2-qa/tests/wl01-api.test.js`.

## 2. Kịch bản và kết quả

1. **QA-01 — Ghi danh khi đã có lịch (US-01/Q02–Q03, P-01a/b).** Điều kiện: patient seed có lịch, bác sĩ seed, ngày và giờ hợp lệ. Kỳ vọng: 200, mục `waiting` đúng chủ/bác sĩ/ngày/giờ; snapshot lịch và slot không đổi. **PASS.**
2. **QA-02 — Ghi danh khi chưa có lịch (US-01/Q02–Q03, P-01a/b).** Điều kiện: patient seed không còn lịch trong DB test, xác nhận trạng thái trước khi gửi; ngày hợp lệ khác QA-01. Kỳ vọng: 200, lưu đúng mục và khung giờ địa phương; snapshot lịch và slot không đổi. **PASS.**
3. **QA-03 — Thiếu ngày (quyết định Human: validation 400).** Điều kiện: patient hợp lệ, bỏ `date`. Kỳ vọng: 400, phản hồi lỗi JSON, không đổi mục chờ. **PASS.**
4. **QA-04 — Giờ kết thúc trước giờ bắt đầu (quyết định Human: validation 400).** Điều kiện: patient hợp lệ, khung 08:00–07:30. Kỳ vọng: 400, phản hồi lỗi JSON, không đổi mục chờ. **PASS.**
5. **QA-05 — Bác sĩ không tồn tại (quyết định Human: 404).** Điều kiện: patient hợp lệ, ID đúng kiểu nhưng không có trong seed, khung hợp lệ. Kỳ vọng: 404, phản hồi lỗi JSON, không đổi mục chờ. **PASS.**
6. **QA-06 — Gửi lặp tuần tự (quyết định Human: trả mục đang `waiting`).** Điều kiện: cùng patient gửi hai lần với cùng bác sĩ, ngày và giờ hợp lệ. Kỳ vọng: cả hai trả 200 và cùng ID/dữ liệu; chỉ thêm một mục; lịch và slot không đổi. **PASS.**
7. **QA-07 — Thiếu danh tính demo (P-01b, hợp đồng 401).** Điều kiện: payload hợp lệ, không gửi header danh tính. Kỳ vọng: 401 và không đổi mục chờ. **PASS.**
8. **QA-08 — Role staff (P-01b, hợp đồng 403).** Điều kiện: staff seed, payload hợp lệ. Kỳ vọng: 403 và không đổi mục chờ. **PASS.**

## 3. Tổng hợp, defects và gaps

- **8 chạy / 8 PASS / 0 FAIL / 0 bỏ qua**, TAP 28,79 giây, exit 0. Không phát hiện defect hay hành vi bất thường trong tám ca. Không cộng bằng chứng Development vào số QA.
- P-01a được kiểm ở API/DB cho cả hai trạng thái lịch, chưa kiểm xác nhận trong UI. P-01b được kiểm bằng role thông thường và chủ bản ghi của patient đăng nhập. P-01a/b là tiêu chí pilot, không phải AC chính thức Day02.
- Chưa kiểm trong lượt QA này: gửi đồng thời (smoke Development có bằng chứng riêng), UI/đổi phiên, Minor R-03, toàn bộ biến thể validation. Không kiểm production hoặc tái tạo khai thác.

**Checkpoint:** Human xác nhận kết quả **8/8 PASS** và cho phép [Bước 03 — Test Analysis](03-test-analysis-report.md). Không phải quyết định release.
