# WB-3 · Activity 2 · Bước 1 — QA Context

## Feature Summary

T10a là lát cắt phân quyền đọc danh sách chờ dành cho staff, dùng danh tính và dữ liệu giả. [Development Handoff](../activity1-development/05-development-handoff.md) ghi Human **PASS – Ready for QA** cho workshop, không phải release. Nguồn: WB-3_4.pdf offset 564–620; [Day02 BR](../../Day02/activity1-requirements/02-BusinessRules.md), [AC](../../Day02/activity1-requirements/04-AcceptanceCriteria.md), [Coding Log](../activity1-development/02-coding-log.md) và [API fixture](../activity1-development/05-api-specification.md). Day02 không thay Frozen Spec của WB-3.

## QA Scope

Trong phạm vi: xác thực và quyền đọc fixture qua API độc lập, gồm đối chứng staff, từ chối patient và request chưa xác thực. Không QA T10 đầy đủ, UI, DB, auth production, dữ liệu thật, API nghiệp vụ hoặc môi trường từ xa. Đây là context; chưa thiết kế hoặc chạy test QA.

## Components Under Test

App [fixture](../activity1-development/02-t10a-workshop.js), resolver danh tính giả, middleware `demoAuth`, `requireRole`, handler đọc và tầng đọc fixture. Điểm tích hợp ưu tiên: HTTP → xác thực → kiểm role → đọc; giữ ranh giới app workshop tách khỏi `server.js`. Hồi quy core trước đây chỉ là bằng chứng bàn giao cho adapter dùng chung, không mở phạm vi QA server chính.

## Critical Business Rules

`D02:Q05` và BR role hiện hành: staff xem danh sách để điều phối; không thêm quyền Doctor/Admin hay quyền ghi. Xác thực trước kiểm role, từ chối trước đọc. `401`/`403` mô tả hành vi fixture/middleware, không phải hợp đồng lỗi nghiệp vụ mới.

## Acceptance Criteria to Verify

`D02:AC-05-03`: patient đã xác thực không nhận dữ liệu danh sách staff và không tới tầng đọc. Staff đọc fixture là đối chứng; từ chối request chưa xác thực là xác nhận biên auth, không phải AC mới. Không tuyên bố xác minh AC-05-01/02 với slot hoặc dữ liệu thật.

## High-Risk Areas

Ưu tiên kiểm ranh giới auth/role trước đọc, không trả fixture khi từ chối và không công khai app workshop. [Review](../activity1-development/04-review-report.md) giữ R2 (danh tính không khớp fixture) và R3 (lỗi tầng đọc) là khoảng trống đã biết. Bằng chứng bàn giao: [unit tests](../activity1-development/03-unit-test-report.md) 3/3, hồi quy core 47/47; không phải kết quả QA mới hoặc bằng chứng production.

## Recommended Testing Strategy

Chọn **API Testing thông thường tại local**, app fixture độc lập bind loopback, chỉ dùng danh tính và dữ liệu tổng hợp. Quan sát hợp đồng HTTP fixture và biên auth/role/đọc qua điểm vào API. Không đề xuất E2E hoặc integration suite riêng ở phạm vi này; không exploit hoặc tái tạo lỗ hổng. Chờ duyệt context trước thiết kế test.

## Open Questions

- **Cần Human xác nhận:** phạm vi local API và thứ tự ưu tiên; R2/R3 có đưa vào QA thiết kế sau hay vẫn giữ ngoài phạm vi.
- **Open:** Q11, DTO/schema và contract waitlist chính thức không thuộc T10a; không suy từ fixture.
- **Checkpoint:** Activity 1 Human PASS; Activity 2 Bước 1 đã soạn, chờ Human duyệt scope/risk/strategy. Chưa Bước 2, chưa test design, chưa chạy QA.
