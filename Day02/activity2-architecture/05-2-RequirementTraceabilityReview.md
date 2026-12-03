# Activity 2 — 5.2 Requirement Traceability Review

Căn cứ: [Business Problem](../activity1-requirements/01-BusinessProblem.md), [Business Rules](../activity1-requirements/02-BusinessRules.md), [User Stories](../activity1-requirements/03-UserStories.md), [Acceptance Criteria](../activity1-requirements/04-AcceptanceCriteria.md), [Requirement Review](../activity1-requirements/05-RequirementReview.md), [Prioritized Backlog](../activity1-requirements/06-PrioritizedBacklog.md), [Impact Analysis](01-ImpactAnalysis.md), [Architecture Decision](03-ArchitectureDecision.md), [Architecture Blueprint](04-ArchitectureBlueprint.md) đã duyệt để review. A chỉ cho workshop. Đã đối chiếu mẫu **Requirement Traceability Matrix** với `WB-2_1.pdf` tr.20–22. “Có điểm thiết kế” không nghĩa là đạt AC; không xác minh runtime.

## Requirement Traceability Matrix

| Requirement | Component | Status | Notes |
|---|---|---|---|
| US-01 Must — Q02/03 | UI, Auth, Waitlist; M0 | Một phần / Missing AC | Kiểm cả người chưa có lịch và người muốn đổi; tham chiếu lịch cũ, dữ liệu/validate Q11 còn mở. |
| US-02 Must — Q02 | UI, Auth, Waitlist; A7 | Một phần / Missing AC và contract | Kiểm tự rút mục mình và không còn được xét; xử lý offer đang hiệu lực còn Open R-04. |
| US-03 Must | UI, Waitlist, Appointment, nguồn mô phỏng; M1–M3, A1/A4/A6 | Có điểm thiết kế | Chứng minh từng nguồn và thứ tự nhiều slot; hai nguồn chỉ mô phỏng. |
| US-04 Must | UI, Auth, Waitlist, Appointment, sweep, báo bác sĩ; M4–M5/A2–A6 | Có điểm thiết kế / Open tích hợp | Kiểm quyền, giao dịch, hiệu lực, lỗi và nghĩa vụ báo bác sĩ. |
| US-05 Must | UI staff, Auth, Waitlist; A1/A6 | Có điểm thiết kế | Kiểm staff kể cả không ứng viên; Q11 phạm vi dữ liệu. |
| AC-03-01 | M1–M3, UI/Waitlist | Có điểm thiết kế | Offer tự động cho đúng người, chỉ MedBook; kiểm từng nguồn. |
| AC-03-02 | M2, Waitlist | Có điểm thiết kế | FIFO và đồng hạng theo thứ tự ghi nhận mục chờ. |
| AC-03-03 | M2, Data/Concurrency | Có điểm thiết kế | Slot sớm nhất; tối đa một offer hiệu lực/người và/slot khi tranh chấp. |
| AC-03-04 | M2/A1 | Có điểm thiết kế | Kiểm riêng sai bác sĩ, ngoài khung giờ, trùng lịch; giữ `available`. |
| AC-03-05 | A4, Appointment | Có điểm thiết kế | Offer không chặn đặt trực tiếp; lịch và slot `booked`. |
| AC-03-06 | M3/A6, Auth | Có điểm thiết kế | Chỉ owner thấy offer; Q11 về trường hiển thị. |
| AC-03-07 / R-01 | M1, Appointment + hai nguồn mô phỏng | Có điểm thiết kế | Hủy thật trong luồng workshop, chạy riêng hai nguồn mô phỏng. |
| AC-03-08 / R-02 | M2, Waitlist/Data | Có điểm thiết kế / Open | Nhiều slot và ứng viên; còn thiếu mốc đợt và dữ liệu thứ tự bền. |
| AC-04-01 | M4, Waitlist/Appointment | Có điểm thiết kế | Lịch/slot `booked`, đóng mục chờ, không tự xác nhận. |
| AC-04-02 | M4, Appointment/Data | Có điểm thiết kế / Open | Đặt mới thành công mới hủy cũ trong cùng giao dịch; xác định lịch cũ. |
| AC-04-03 | M5, Appointment/báo bác sĩ | Một phần / Open Q09 | Staff xác nhận; chưa có kênh và bằng chứng bác sĩ nhận thông báo. |
| AC-04-04 | M4/A4, Appointment | Có điểm thiết kế | Xung đột giờ trước accept; không tạo lịch sai, giữ lịch cũ. |
| AC-04-05 | A2, Waitlist | Có điểm thiết kế | Decline không đặt/đổi, giữ mục chờ; xét tiếp nếu slot trống. |
| AC-04-06 | A3, Waitlist/sweep | Có điểm thiết kế / Open T | Không phản hồi và phản hồi muộn; giữ mục chờ, xét tiếp nếu slot trống, không cập nhật lịch từ phản hồi muộn. |
| AC-04-07 | A4, Appointment/Waitlist | Có điểm thiết kế | Slot bị đặt trước accept, không đặt thêm, không giải phóng lịch cũ. |
| AC-04-08 | A6/M5, Auth | Có điểm thiết kế | Kiểm riêng patient khác và staff phản hồi thay, patient xác nhận lịch. |
| AC-04-09 / R-02 | A2/A3, Waitlist/Data | Có điểm thiết kế / Open | Không mời lại cùng người/slot/đợt sau decline/expiry; cần định danh đợt. |
| AC-04-10 / R-03 | M3/A3, Waitlist | Có điểm thiết kế / Open T | Hiệu lực mất đúng T+60, không chờ sweep. |
| AC-04-11 / R-03 | A4, Appointment/Waitlist | Có điểm thiết kế / Open Q08 | Mất hiệu lực ngay khi slot bị đặt; kiểm đọc lẫn phản hồi, không tạo lịch thêm. |
| AC-04-12 / R-03 | A5, Waitlist/Data | Có điểm thiết kế / Open contract | Phản hồi lặp không tạo giao dịch đặt/đổi mới; chưa chốt dạng trả về. |
| AC-04-13 / R-03 | M4/A5, Appointment/Data | Có điểm thiết kế | Lỗi giữa đổi: không tạo lịch mới, lịch và slot cũ giữ nguyên. |
| AC-05-01 | A1, UI staff/Auth/Waitlist | Có điểm thiết kế / Open Q11 | Staff xem danh sách đang hoạt động; chưa chốt trường. |
| AC-05-02 | A1, Slot/UI staff | Có điểm thiết kế | Không ứng viên, slot vẫn `available`; staff vẫn xem. |
| AC-05-03 | A6, Auth | Có điểm thiết kế | Patient không xem danh sách staff; không thêm Doctor/Admin. |
| BR — một bác sĩ/lịch, không trùng giờ, một lịch hoạt động/slot | M2/M4, Appointment/Slot/Data | Có điểm thiết kế | Kiểm liên kết bác sĩ, tranh chấp theo bệnh nhân và index theo slot. |
| BR — chỉ đặt `available`, đặt thành công `booked`, slot đã đặt trả 409 | M4/A4, Appointment | Một phần | Giữ 409 ở luồng đặt hiện hành; blueprint chưa nêu rõ bằng chứng tương thích. Không đồng nhất 409 baseline với contract phản hồi offer đang mở. |
| BR — hủy, giải phóng và quyền hủy/đổi | M1/M4, Appointment/Auth/Data | Một phần | Không mở slot còn lịch hoạt động; `cancelled` là cuối. Blueprint nói hủy hợp lệ nhưng chưa nêu rõ kiểm patient chỉ hủy lịch mình, staff hủy mọi lịch; không suy luồng offer cấp quyền staff phản hồi thay. Xác minh không hồi quy quyền đổi lịch staff hiện hành. |
| BR — xác nhận và báo bác sĩ; role hiện hành | M5/A6, Auth/Appointment | Một phần / Open Q09 | Chỉ staff xác nhận `booked` → `confirmed`; không xác nhận lịch `cancelled`; giữ nghĩa vụ báo bác sĩ; không thêm role. |

## Missing / Unused / Open

- **Missing:** AC riêng cho US-01/02 chưa có trong package đã duyệt. Khả năng tự rút đã có điểm thiết kế nhưng chưa có contract; chưa thấy thao tác rút trong checkout được [Impact Analysis](01-ImpactAnalysis.md) rà. Cần bổ sung truy vết tương thích 409, quyền hủy/đổi baseline và bằng chứng báo bác sĩ. Không tự thêm AC hay sửa BR.
- **Unused:** Không thấy component dư trong Structural View: UI/Auth/Waitlist → US-01–05; Appointment/Slot → US-03/04; hai nguồn mô phỏng → AC-03-07; sweep → AC-04-06/09; báo bác sĩ → AC-04-03/BR. Dấu vết đợt/phục hồi có mục đích R-02/A8 nhưng chưa phải schema đã duyệt. Worker/broker, email/SMS offer và role mới không thuộc A workshop.
- **Open:** R-04 rút khi có offer; T kỹ thuật, nhận diện đợt/thứ tự, tham chiếu lịch cũ, phục hồi/rollback sau commit; Q08 hiển thị/hợp đồng lỗi; Q09 kênh báo bác sĩ; Q10 không liên hệ được và đổi lịch sau xác nhận; Q11 dữ liệu, validate, phạm vi staff, lưu giữ/audit; Q12 chỉ số/baseline/ngưỡng. Không dùng Open làm tiêu chí pass/fail đã chốt.

## Improvement Suggestions

Bổ sung AC cho US-01/02 sau khi Human rà; truy vết quyền hủy/đổi và 409 baseline thành kiểm thử hồi quy riêng; chuẩn bị kiểm thử cạnh tranh, T+60, lỗi đổi lịch và phục hồi sau commit. Rà ngược API trong [Design Context](06-DesignContext.md): auth/tra cứu/đặt/hủy/xác nhận phục vụ baseline hoặc luồng mới; API waitlist phục vụ US-01–05. Chưa thấy API mới dư; khả năng rút còn thiếu hợp đồng, không phải một endpoint đã chốt.

## Blocker / Human Checkpoint

**Nghiệm thu đủ Must:** US-01/02 thiếu AC riêng; US-02 chưa đủ contract và hành vi cạnh tranh với offer; các AC điều phối/đổi lịch cần bằng chứng về T, đợt và lịch cũ. Nghĩa vụ báo bác sĩ vẫn phải được kiểm; Human xác nhận cách chứng minh trong workshop. **Production:** chưa kiểm chứng tích hợp thật, thông báo/ngoại lệ, dữ liệu thật và vận hành. Human phân loại blocker, giao chủ xử lý và quyết định có chuyển bước hay không; review không thay quyết định và không sửa rule.
