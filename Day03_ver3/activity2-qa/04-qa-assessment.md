# WB-3 · Activity 2 · Bước 04 — QA Assessment WL-01

## 1. QA Summary

Theo WB-3_4.pdf tr. 20–21. Căn cứ [QA Context](01-qa-context.md), [Test Execution](02-test-execution-report.md), [Test Analysis đã duyệt](03-test-analysis-report.md) và [Development Handoff](../activity1-development/05-development-handoff.md). Human xác nhận **8/8 PASS**, 0 fail, 0 bỏ qua. Không phát hiện defect mới trong phạm vi chạy. Không chạy thêm test ở Bước 04.

## 2. Test Coverage Summary

- **QA:** 8 ca API + integration qua Express main app và PostgreSQL 16 local cô lập với dữ liệu tổng hợp. Không chạy E2E trình duyệt.
- **Development, không cộng vào QA:** [62/62](../activity1-development/04-review-report.md) gồm 13 unit, 47 regression baseline và 2 ca handler UI dùng DOM mô phỏng. [Smoke Dev riêng](../activity1-development/02-coding-log.md): tám yêu cầu đồng thời trả cùng ID và lưu một mục `waiting`; không phải ca QA.

## 3. Acceptance Criteria Verification

- **US-01/Q02–Q03, P-01a — xác minh ở API/DB:** QA-01/02 kiểm bệnh nhân có/chưa có lịch, mục lưu đúng chủ, bác sĩ, ngày và giờ địa phương; lịch và slot không đổi. Chưa xác minh xác nhận UI qua trình duyệt; Dev có bằng chứng handler.
- **P-01b — xác minh hợp đồng demo:** QA-01/02 đối chiếu chủ mục với patient đăng nhập; QA-07/08 xác nhận 401/403 và không ghi mục. Không suy rộng sang xác thực production. P-01a/b là tiêu chí pilot, không phải AC chính thức Day02.
- **Validation và bác sĩ — xác minh ca đã chọn:** QA-03/04 trả 400, QA-05 trả 404; không đổi mục chờ. Không bao phủ mọi biến thể đầu vào.
- **Gửi lặp — xác minh tuần tự:** QA-06 trả cùng ID, chỉ thêm một mục, lịch và slot không đổi. Chưa xác minh đồng thời trong QA; có smoke Dev riêng.

## 4. Remaining Risks

Chưa kiểm trực tiếp reset form và phản hồi cũ khi đổi phiên trong trình duyệt. Minor R-03 từ Dev Review còn mở: bộ lọc bác sĩ có thể làm mất lựa chọn trên form; không phải defect mới từ QA. Kiểm đồng thời chưa lặp lại ở QA. Demo auth và dữ liệu tổng hợp không cung cấp bằng chứng production.

## 5. Recommendations

Giữ QA-01–08 làm baseline. Ưu tiên xác minh UI trực tiếp và đổi phiên nếu Human mở rộng phạm vi; xem lại R-03 nếu ảnh hưởng demo. Chạy lại kiểm đồng thời trên DB tổng hợp nếu đổi migration/repository hoặc cần bằng chứng QA độc lập. Không mở rộng kết luận cho toàn bộ feature waitlist.

## 6. QA Assessment

**AI recommendation: Ready with Known Risks — chỉ WL-01 trong workshop.** Luồng chính, lưu đúng dữ liệu, quyền demo và gửi lặp tuần tự có bằng chứng QA; phần UI, đổi phiên và đồng thời còn giới hạn như trên. Không phải quyết định phát hành production.

**Human Decision: Ready with Known Risks.** Chốt WL-01 cho workshop; không duyệt production. Các rủi ro và khoảng trống kiểm thử ở trên vẫn mở.
