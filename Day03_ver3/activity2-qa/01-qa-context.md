# WB-3 · Activity 2 · Bước 1 — QA Context WL-01

## 1. Feature Summary

WL-01 / US-01: bệnh nhân tự ghi danh với bác sĩ và khung giờ mong muốn trong main app MedBook, dù đã có lịch hay chưa. Human đã chốt PASS bàn giao QA, chưa duyệt release. Nguồn: [Day02 US](../../Day02/activity1-requirements/03-UserStories.md), [Day02 rules](../../Day02/activity1-requirements/02-BusinessRules.md), [Context §4](../activity1-development/01-development-context.md), [handoff](../activity1-development/05-development-handoff.md). Phạm vi theo WB-3_4.pdf offset 564–620.

## 2. QA Scope

Ghi danh patient, phản hồi API/UI, dữ liệu bền, hành vi gửi lặp, không đổi lịch/slot, cách ly trạng thái biểu mẫu giữa phiên. Ngoài phạm vi: rút/đọc waitlist, màn staff, offer, matching, thông báo, đổi lịch, production auth và release. Bước này không thiết kế hay chạy test QA.

## 3. Components Under Test

Form/handler patient và chuyển phiên trong [`public/js/views`](../../public/js/views); Express/demo auth/role → [route](../../src/routes/waitlist.routes.js) → [service](../../src/services/waitlistService.js) → [repository](../../src/repositories/waitlistRepository.js) → [migration PostgreSQL](../../src/db/migrate.js). Điểm tích hợp ưu tiên: UI → API → DB; reset và phản hồi UI lúc chuyển phiên; ranh giới không ghi lịch/slot. Dùng [hợp đồng API đã bàn giao](../activity1-development/05-api-specification.md).

## 4. Critical Business Rules

US-01/Q02–Q03: patient tự ghi danh; khung gồm ngày và hai giờ địa phương bệnh viện; không phụ thuộc slot trống. Chủ mục từ auth, không từ body. Trùng đúng chủ/bác sĩ/ngày/giờ khi còn `waiting` trả mục hiện có. Dữ liệu sai trả 400; bác sĩ không tồn tại trả 404; thiếu danh tính demo trả 401, role không phù hợp trả 403. Ghi danh không đặt hay giữ slot.

## 5. Acceptance Criteria to Verify

- **P-01a — tiêu chí pilot:** bệnh nhân có lịch hoặc chưa có lịch nhận xác nhận; mục `waiting` lưu đúng chủ, bác sĩ và khung mong muốn; lịch/slot không đổi.
- **P-01b — tiêu chí pilot:** chỉ cho patient đã xác thực ghi danh; chủ mục luôn theo auth. Không coi P-01a/b là AC chính thức Day02; [AC Day02](../../Day02/activity1-requirements/04-AcceptanceCriteria.md) không có AC riêng cho US-01.
- Đối chiếu quyết định Human về lỗi, giờ địa phương và gửi lặp. Cách ly form và phản hồi phiên cũ là yêu cầu bản sửa review, không phải AC nghiệp vụ mới.

## 6. High-Risk Areas

Ưu tiên tính đúng chủ và không tác động lịch/slot, không tạo mục trùng khi ghi đồng thời, không lệch ngày/giờ, không giữ trạng thái form khi đổi phiên. Minor R-03: bộ lọc bác sĩ có thể làm mất lựa chọn. [Review](../activity1-development/04-review-report.md) ghi 62/62 ở Development; hai ca UI dùng DOM mô phỏng, chưa kiểm trình duyệt hoặc thao tác đổi phiên trực tiếp. [Smoke](../activity1-development/02-coding-log.md) là bằng chứng Development riêng, không phải kết quả QA.

## 7. Recommended Testing Strategy

Ưu tiên **API + integration thông thường** trên main app Express và PostgreSQL local cô lập, chỉ dùng dữ liệu tổng hợp và tài khoản demo. API đối chiếu hợp đồng; integration đối chiếu lưu bền, phản hồi UI và ranh giới không ghi lịch/slot. Tái dùng [unit report](../activity1-development/03-unit-test-report.md) để tránh lặp phạm vi mock. Chưa đề nghị E2E trình duyệt là bắt buộc; để Human chọn nếu cần kiểm tương tác trực tiếp. Không dùng production, dữ liệu thật, exploit hoặc quy trình tái tạo khai thác.

## 8. Open Questions

- **Đã duyệt:** API + integration chức năng cho Bước 02; không kiểm UI trực tiếp trong lượt này.
- **Cần xác nhận:** môi trường PostgreSQL tổng hợp cô lập có sẵn cho QA; Minor R-03 chỉ ghi nhận hay cần ưu tiên xác minh?
- Không tự chốt retention/audit, giới hạn ngoài pilot hoặc chuẩn production. **Checkpoint:** Human đã duyệt QA Context và chọn API + integration trên PostgreSQL local cô lập, dữ liệu tổng hợp. Chỉ cho phép Bước 02; không duyệt Bước 03.
