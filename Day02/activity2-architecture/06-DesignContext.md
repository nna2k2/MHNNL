# Design Context — Mục lục bàn giao Activity 2

> **Bàn giao (handoff):** `06` là số thứ tự hồ sơ, không phải bước workbook. Trạng thái mới nhất nằm tại Human Checkpoint cuối tài liệu.

Theo `WB-2_1.pdf` tr.20–22. Human chọn A cho workshop và duyệt Blueprint để review; kết quả Bước 5 chưa được Human phê duyệt. Hồ sơ giúp lập kế hoạch và thiết kế kiểm thử, không thay quyết định về Open hoặc xác nhận runtime/production.

## Mục lục

- **Requirement Context:** [Business Problem](../activity1-requirements/01-BusinessProblem.md), [Business Rules và quyết định R-01–03](../activity1-requirements/02-BusinessRules.md), [User Stories](../activity1-requirements/03-UserStories.md), [Acceptance Criteria](../activity1-requirements/04-AcceptanceCriteria.md), [Requirement Review](../activity1-requirements/05-RequirementReview.md), [Prioritized Backlog](../activity1-requirements/06-PrioritizedBacklog.md) (US-01–05 Must).
- **Impact và lựa chọn:** [Impact Analysis](01-ImpactAnalysis.md), [Architecture Alternatives](02-ArchitectureAlternatives.md), [Architecture Decision](03-ArchitectureDecision.md).
- **Component Design, Interaction Flow, Data Model, State Transition:** lần lượt xem mục 1, mục 2, mục 3 và các cột State của mục 2 trong [Architecture Blueprint](04-ArchitectureBlueprint.md).
- **API & Event Catalogue:** bên dưới; đối chiếu baseline/checkout tại [Impact Analysis](01-ImpactAnalysis.md), luồng đích tại [Blueprint](04-ArchitectureBlueprint.md).
- **Review:** [Security & Reliability](05-1-SecurityReliabilityReview.md), [Requirement Traceability](05-2-RequirementTraceabilityReview.md). **Trình bày:** [Activity 2 — 5 phút](../slides/02-Activity2-Slide.md).

## API & Event Catalogue

**Hiện có — baseline:** API dưới `/api`; auth `GET /demo-users`, `POST /demo-login`, `GET /me`; tra cứu `GET /specializations`, `/doctors`, `/doctors/:id/slots`, `/slots/available`; staff quản lý slot `GET/POST /slots`, `PUT /slots/:id`; đặt và xem lịch `POST /appointments`, `GET /my-appointments`, staff `GET /appointments`; hủy `POST /appointments/:id/cancel`, staff xác nhận `POST /appointments/:id/confirm`. Chưa xác nhận endpoint riêng cho đổi lịch/thông báo. Giữ quyền và tính tương thích baseline.

**Hiện có — checkout, chưa kiểm chứng runtime:** `POST /api/waitlist`, `GET /api/my-waitlist`, `GET /api/my-offers`, `POST /api/offers/:id/respond` cho patient; `GET /api/waitlist` cho staff. Có điểm gọi điều phối từ hủy lịch và sweep expiry; không suy rằng đã có đối soát toàn bộ slot. Code waitlist chưa được theo dõi tại thời điểm rà; không coi là baseline đã commit.

**Đề xuất — API:** Mở rộng điểm phản hồi offer và các luồng đặt/hủy để kiểm quyền, hiệu lực và giao dịch nhất quán; thêm khả năng tự rút theo US-02. Chưa chốt route/method rút, payload hay mã lỗi cho API phản hồi offer.

**Đề xuất — điểm gọi nội bộ, không phải public API/broker event:** (1) Appointment/Slot commit mở slot và gọi Waitlist xét theo R-02; hai nguồn mô phỏng dùng cùng điểm gọi. (2) Sweep nội bộ xét tiếp sau timeout và phục hồi công việc tồn, không quyết định hiệu lực offer. (3) Staff xác nhận kích hoạt điểm báo bác sĩ, tách khỏi công bố offer chỉ trong MedBook. Dấu vết bền cho phục hồi là đề xuất, không phải catalog sự kiện đã triển khai.

**Open — không tự suy hợp đồng:** T kỹ thuật, định danh/thứ tự đợt, tham chiếu lịch cũ, contract rút khi có offer, hiển thị/mã lỗi phản hồi, schema và cơ chế phục hồi/rollback, kênh báo bác sĩ. Q10–Q12 vẫn mở theo hai review. US-01/02 thiếu AC riêng.

## Human Checkpoint

**Human đã duyệt hai báo cáo review và chốt hồ sơ Activity 2 cho workshop; chưa duyệt triển khai.** Giữ các khoảng trống và biện pháp chưa chốt ở trạng thái Open. Hai nguồn mô phỏng không xác nhận tích hợp thật. Không sửa rule hoặc mã.
