# WB-3 · Activity 2 · Bước 1 — QA Context

## Feature Summary

T01: Bệnh nhân demo đã đăng nhập, chưa có lịch, tự ghi danh chờ cho bác sĩ/ngày/khung giờ mong muốn. Human đã duyệt PASS bàn giao QA, không phải PASS demo hoặc release. Căn cứ WB-3 dòng 563–622, [US-01](../../Day02/activity1-requirements/03-UserStories.md), [BR/Q](../../Day02/activity1-requirements/02-BusinessRules.md), Blueprint M0 và gói bàn giao: [handoff](../activity1-development/05-development-handoff.md), [API](../activity1-development/api-specification.md), [unit report](../activity1-development/03-unit-test-report.md), [coding log và đường dẫn mã](../activity1-development/02-coding-log.md).

## QA Scope

Chỉ ghi danh hợp lệ qua API và ghi–đọc lại trên PostgreSQL demo cô lập. Phạm vi xác minh: owner là hồ sơ bệnh nhân từ ngữ cảnh xác thực, không phải ID tài khoản; dữ liệu nhu cầu và trạng thái lưu đúng; không phát sinh hoặc thay đổi lịch/slot/offer. Không gồm UI, người muốn đổi lịch, rút mục, điều phối offer, hành vi lỗi hoặc tái hiện lỗ hổng. Bước này không thiết kế hoặc thực thi test.

## Components Under Test

- API `POST /api/waitlist`: Express mount, demo auth, role patient, ánh xạ tài khoản sang hồ sơ bệnh nhân và truyền owner cho service.
- `registerWaitlist`, repository waitlist, mô hình `waitlist_entries` và dữ liệu bác sĩ/hồ sơ tham chiếu trong PostgreSQL demo.
- Điểm nối ưu tiên: auth → `req.user.patientId` → route/service; service → repository → INSERT và đọc lại mục chờ. Lịch/slot/offer chỉ là ranh giới không tác động, không kiểm nghiệp vụ các module này.

## Critical Business Rules

- US-01/Q02 và BR role: bệnh nhân tự ghi danh cho mình; owner từ ngữ cảnh auth server. Chưa có lịch là điều kiện fixture, không phải điều kiện loại người đã có lịch khỏi US-01.
- US-01/Q03 và Blueprint M0: giữ đúng bác sĩ và khung giờ mong muốn; dùng ngày cụ thể trong demo. Ghi danh tạo mục `waiting`, không đặt/đổi lịch, giữ chỗ hoặc phát offer.

## Acceptance Criteria to Verify

Điểm demo T01 đã duyệt: mục `waiting` thuộc đúng bệnh nhân đang đăng nhập, đúng bác sĩ, ngày và khung giờ; không tạo/đổi lịch hoặc tạo offer. Cần bằng chứng lưu và đọc lại thật, không chỉ response hoặc mock. Day02 chưa có AC riêng cho US-01; HTTP 201, tên trường và format mô tả trong API spec là quan sát checkout, không phải tiêu chí mới đã duyệt.

## High-Risk Areas

- **Ưu tiên R01:** nhầm ID tài khoản với ID hồ sơ; unit test nhận trực tiếp patient ID nên chưa chứng minh wiring HTTP/auth.
- **Ưu tiên R02:** schema, FK và kết quả ghi–đọc thực tế chưa kiểm chứng; unit mock 1/1 pass không chạy PostgreSQL.
- **R03 đã chấp nhận:** lỗi đọc sau ghi có thể làm kết quả không rõ. Ghi nhận, không mở rộng sang hành vi lỗi.

## Recommended Testing Strategy

Đề xuất **API Testing + Integration Testing**: API cho ngữ cảnh xác thực/owner và kết quả ghi danh; integration cho ghi–đọc PostgreSQL thật và giới hạn tác động dữ liệu. Không đề xuất UI End-to-End cho T01. Human xác nhận phạm vi, ưu tiên R01/R02 và loại kiểm thử trước bước tiếp theo.

## Open Questions

- **Blocker thực thi — cần xác nhận:** chưa có PostgreSQL demo cô lập đã xác minh truy cập, schema và kết nối đúng đích. Lần thử unit trước khi sửa mock bị từ chối kết nối localhost; đó không phải kiểm tra hiện trạng môi trường. Cần Human xác nhận instance cô lập và quyền truy cập; không dùng DB chung/production hoặc reset.
- **Cần xác nhận fixture:** bệnh nhân giả đã xác thực, liên kết hồ sơ, user ID khác patient ID và chưa có lịch; bác sĩ seed tồn tại, ngày/khung giờ demo hợp lệ. Chưa xác nhận dữ liệu thực có sẵn.
- **Checkpoint:** Human đã duyệt QA Context và chọn API + integration cho ca hợp lệ T01. Chỉ chạy PostgreSQL khi đã xác minh môi trường demo cô lập; không reset. Xem [Bước 2](02-test-execution-report.md) để biết bằng chứng thực thi.
