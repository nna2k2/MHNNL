# WB-3 · Activity 2 · Bước 03 — Test Analysis WL-01

## 1. Test Execution Summary

Theo WB-3_4.pdf offset 686–740. Human xác nhận [lượt QA Bước 02](02-test-execution-report.md): QA-01–QA-08 đều PASS; 8 chạy, 0 fail, 0 bỏ qua, TAP 28,79 giây, exit 0. Express main app và PostgreSQL 16 cô lập dùng dữ liệu tổng hợp. Không chạy lại test ở bước phân tích.

## 2. Defects Identified

Không phát hiện defect mới hoặc hành vi bất thường trong tám ca. Không phân mức Critical/High/Medium/Low khi không có defect QA quan sát được. R-03 là Minor đã ghi ở [Dev Review](../activity1-development/04-review-report.md), không phải phát hiện của lượt QA này.

## 3. Impact Assessment

- **US-01/Q02–Q03, P-01a:** QA-01/02 xác nhận cả hai trạng thái lịch ghi danh được qua API; DB lưu mục `waiting` đúng bác sĩ, ngày và giờ địa phương, lịch/slot không đổi. Chưa xác nhận phần UI của P-01a trong lượt QA.
- **P-01b:** QA-01/02 đối chiếu chủ mục với patient đăng nhập; QA-07/08 xác minh 401/403 và không thay đổi mục chờ. Đây là bằng chứng hợp đồng demo, không phải đánh giá xác thực production.
- **Quyết định Human:** QA-03/04/05 xác nhận 400/404 cho đầu vào được chọn; QA-06 xác nhận gửi lặp tuần tự trả cùng ID và chỉ thêm một mục. P-01a/b là tiêu chí pilot, không phải AC chính thức Day02.

## 4. Possible Root Causes

Không có ca fail nên không có nguyên nhân lỗi QA để kết luận. Khoảng trống UI/đổi phiên và đồng thời do phạm vi lượt chạy chỉ dùng API, với lặp tuần tự; không phải dấu hiệu bản sửa hỏng. Với Minor R-03, Dev Review ghi nhận danh mục ghi danh dùng chung kết quả lọc bác sĩ, nên lựa chọn có thể bị bỏ khi lọc; chưa xác minh lại ở QA.

## 5. Regression Testing Recommendations

Giữ QA-01–08 làm baseline khi thay đổi hợp đồng ghi danh, quyền hoặc lưu trữ. Khi sửa migration/repository, ưu tiên xác nhận lại ghi đồng thời và không đổi lịch/slot trên DB tổng hợp. Khi sửa UI/phiên hoặc R-03, ưu tiên kiểm xác nhận, reset form và lựa chọn bác sĩ qua tương tác UI được Human duyệt. Đây là đề xuất, chưa bổ sung hoặc chạy test.

## 6. Open Issues

- QA chưa kiểm đồng thời; [smoke Development](../activity1-development/02-coding-log.md) ghi tám yêu cầu đồng thời trả cùng ID và một mục, không cộng vào 8 ca QA.
- QA chưa kiểm UI/đổi phiên hoặc R-03. [Dev Review](../activity1-development/04-review-report.md) ghi hai ca handler UI với DOM mô phỏng và rà bản sửa phiên; không thay kiểm tương tác trực tiếp. Minor R-03 giữ nguyên theo quyết định trước đó.
- Validation mới bao phủ biến thể đã chọn. Không suy rộng sang mọi đầu vào hoặc production.

**Checkpoint:** Human duyệt Test Analysis Bước 03 và cho phép [QA Assessment Bước 04](04-qa-assessment.md). Quyết định cuối về mức sẵn sàng vẫn chờ Human.
