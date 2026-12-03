# WB-3 · Activity 1 · Bước 5 — Development Handoff

**Phạm vi:** T01, bệnh nhân demo đã đăng nhập và chưa có lịch tự ghi danh; chỉ API–lưu trữ. Căn cứ: WB-3 dòng 473–539, [Task Plan](00-task-plan.md), [Context](01-development-context.md), [Coding Log](02-coding-log.md), [Unit Report](03-unit-test-report.md), [Review Report](04-review-report.md). Hồ sơ hướng tới QA, không phải phê duyệt phát hành.

## Sáu tiêu chí Quality Gate

1. **Đạt — Đúng phạm vi.** T01 đã được Human chọn. Tái sử dụng `server.js`, auth/role, `src/routes/waitlist.routes.js`, `src/services/waitlistService.js`, `src/repositories/waitlistRepository.js` và schema trong `src/db/migrate.js`. Không tạo/sửa production code, không làm UI, offer, đặt/đổi lịch hay toàn bộ US-01.
2. **Đạt — BR và điểm demo đã được thể hiện trong mã.** Code tĩnh lấy owner từ auth, lưu bác sĩ/ngày/khung giờ với `waiting`, không gọi ghi lịch, slot hay offer trên đường đăng ký; test mock hỗ trợ phần service–repository. Căn cứ US-01/Q02–Q03 và Blueprint M0. Điểm demo T01 được duyệt, không phải AC chung US-01. Đạt ở mức review triển khai; **chưa đạt bằng chứng runtime đầu-cuối**, giao QA.
3. **Đạt — Unit test đã thực thi và đạt phạm vi đã duyệt.** [Test T01](tests/t01-registration.test.js) chạy mục tiêu trên Node v22.12.0: 1 pass, 0 fail với mock chặn DB. Test mới duy nhất; không chứng minh HTTP/auth hoặc PostgreSQL thật. Human đã duyệt Bước 3.
4. **Đạt — Code Review hoàn thành.** Review tĩnh ghi 2 Major về bằng chứng, 1 Minor về độ tin cậy. Human đã chấp nhận rủi ro cho bàn giao QA và không sửa code/test. Findings không được coi là đã khắc phục.
5. **Đạt — Không còn Critical chưa xử lý.** Không phát hiện Critical trong phạm vi review tĩnh. Không suy ra không có lỗi ngoài phạm vi hoặc đã sẵn sàng release.
6. **Đạt — Đã ghi hạn chế, giả định và rủi ro.** R01: HTTP/auth và owner chưa kiểm chứng; R02: PostgreSQL schema/ghi–đọc thật chưa kiểm chứng; R03: lỗi đọc sau ghi có thể làm kết quả không rõ. Demo chỉ dùng fixture giả có một bệnh nhân chưa có lịch và một ngày/khung giờ; chưa xác minh fixture runtime. [API specification](api-specification.md) tách hành vi checkout với điểm demo đã duyệt.

## Kết luận và đầu vào cho QA

**AI: PASS – Ready for QA**, chỉ cho T01: đủ ngữ cảnh, mã reuse, unit evidence và review để QA bắt đầu kiểm chứng. Không đồng nghĩa demo đạt, không phê duyệt release. **Quyết định cuối của Human: PASS – Ready for QA**, chỉ T01. Phê duyệt bàn giao không xác nhận demo đạt hoặc phê duyệt release. Bàn giao cho [QA Context Bước 1](../activity2-qa/01-qa-context.md).

- **Hoàn thành:** phân rã và chọn T01, chốt context/điểm demo, xác định mã reuse, một unit test mock, review tĩnh và tài liệu API phạm vi T01. Không sửa app/test ở bước này.
- **Giao QA:** Mang R01/R02 sang QA: xem xét bằng chứng owner qua HTTP và trạng thái ghi–đọc trên PostgreSQL cô lập, đúng bác sĩ/ngày/khung giờ, không đổi lịch/slot/offer. R03 giữ là rủi ro đã biết; không đặt kỳ vọng lỗi mới. Không bắt đầu Activity 2 hay chạy kiểm thử tại đây.

## Ghi chú trình bày 5 phút

1. **0:00–1:00 | Task.** US-01 chia T01 ghi danh qua API–lưu trữ cho bệnh nhân chưa có lịch và T02 hoàn thiện UI/nhánh muốn đổi. Các task còn lại bao phủ rút mục, xét và phát offer, phản hồi/đặt–đổi, xác nhận và staff xem. Chọn duy nhất T01 vì không phụ thuộc điều phối.
2. **1:00–2:00 | Implementation.** Trình bày auth → route → service → repository → `waitlist_entries`; giữ nguyên production code; thêm unit test ở Bước 3, không nhận phần checkout sẵn là diff mới.
3. **2:00–3:00 | Verification.** 1/1 pass với mock; 0 Critical, 2 Major về bằng chứng, 1 Minor lỗi sau ghi. Nhấn mạnh chưa biết kết quả HTTP/DB thật.
4. **3:00–4:00 | Human–AI.** AI phân rã, truy vết reuse, viết test và nêu khoảng trống. Human chọn T01, duyệt điểm demo, duyệt reuse/test và chấp nhận chuyển rủi ro review sang QA không sửa mã.
5. **4:00–5:00 | Quality Gate.** AI đề xuất PASS vào QA cho slice hẹp; nêu R01–R03 và lý do không phải release. Mời Human chốt PASS hoặc FAIL; dừng trước Activity 2.
