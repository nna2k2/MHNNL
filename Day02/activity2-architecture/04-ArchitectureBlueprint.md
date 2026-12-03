# Activity 2 — Bước 4: Architecture Blueprint

WB-2 tr. 17–20; [Architecture Decision](03-ArchitectureDecision.md) (Human chọn A cho workshop), [Impact Analysis](01-ImpactAnalysis.md), [Acceptance Criteria](../activity1-requirements/04-AcceptanceCriteria.md), [Business Rules](../activity1-requirements/02-BusinessRules.md), [Prioritized Backlog](../activity1-requirements/06-PrioritizedBacklog.md). US-01–05 đều Must. Kiến trúc A: cùng ứng dụng Express và PostgreSQL, gọi điều phối đồng bộ, tận dụng sweep nội bộ cho timeout/tái xét; không thêm worker/broker. Bảng phân biệt mã working tree HEAD `dd5a8b8` (có file waitlist chưa theo dõi; chưa kiểm chứng runtime) với thiết kế đề xuất. Baseline PDF không liệt kê API waitlist.

## 1. Structural View

| Component | Reuse / Extend / New | Responsibility và liên kết | Requirement liên quan |
|---|---|---|---|
| MedBook UI | Reuse shell / New màn waitlist và offer | Bệnh nhân ghi danh/rút, xem và tự phản hồi; staff xem danh sách để điều phối. Gọi API MedBook, không tự quyết quyền hay hiệu lực. | US-01–05; AC-03-01/06, AC-04-01/05/08, AC-05-01–03; Q02/Q05/Q09/Q11 |
| Express routes, auth/role | Reuse / Extend | Dùng router hiện có, thêm khả năng rút (hợp đồng mở). Kiểm role và chủ sở hữu qua service; không thêm Doctor/Admin, không phản hồi thay. | US-01–05; AC-03-06, AC-04-08, AC-05-03; Q02/Q05, BR phân quyền |
| Appointment/slot service và repositories | Reuse / Extend | Sở hữu thay đổi lịch/slot, kiểm trùng giờ, đặt/đổi nguyên tử và xác nhận staff. Cấp điểm nối cho điều phối và đồng bộ mất hiệu lực khi slot được đặt. | US-03/04; AC-03-05/07, AC-04-01–04/07/11–13; R-01/R-03, BR đặt/hủy/xác nhận |
| Waitlist service/repository | Reuse / Extend | Sở hữu mục chờ/offer; xét tập slot đúng R-02, lọc/FIFO, áp giới hạn offer và lịch sử cùng đợt. Phối hợp booking trong cùng giao dịch khi accept hợp lệ. | US-01–05; AC-03-01–08, AC-04-05–13, AC-05-01/02; Q02–Q08/R-02–03 |
| Hai nguồn mô phỏng | New, nội bộ workshop | Đưa slot thực sự khả dụng do đổi lịch bác sĩ hoặc điều chỉnh kế hoạch vào cùng điểm điều phối; không mở API công khai hoặc giả định tích hợp thật. | US-03; AC-03-01/07; Q01/R-01 |
| Sweep nội bộ | Reuse / Extend | Xét tiếp offer hết hạn và rà công việc điều phối còn tồn; dùng cùng logic xét ứng viên. Không phải nguồn quyết định hiệu lực tại T+60. | US-04; AC-04-06/09/10; Q07/R-02–03 |
| Thông báo bác sĩ | Reuse nghĩa vụ / Extend điểm nối nếu cần | Kích hoạt theo xác nhận staff, không phải khi accept. Kênh hiện hành chưa xác nhận; offer chỉ trong MedBook. | US-04; AC-04-03; Q09, BR xác nhận |

## 2. Interaction View

API bên dưới có prefix `/api`. Gọi nội bộ không phải API công khai hay broker event. Đề xuất ranh giới A: commit nghiệp vụ mở slot trước, gọi điều phối đồng bộ sau commit; điều phối dùng giao dịch riêng. Dấu vết cần xét phải bền cùng thay đổi mở slot nếu cần để sweep phục hồi sau lỗi/crash; cách lưu và định danh đợt còn xác nhận. Accept/đổi lịch vẫn commit nguyên tử, không chờ sweep. Đây là thiết kế đề xuất, không phải hành vi checkout đã có.

### Main Flow — Slot khả dụng → offer → chấp nhận → staff xác nhận

| Step | Actor/Comp. | Action | API/Event | Input → Output chính | State / Truy vết |
|---|---|---|---|---|---|
| M0 | Patient → Waitlist | Tự ghi danh | `POST /api/waitlist` (có) | Danh tính, bác sĩ/ngày/khung giờ → mục chờ; tham chiếu lịch cũ cần làm rõ | `waiting`; US-01/Q02–03, chưa có AC riêng |
| M1 | Patient/staff hoặc nguồn mô phỏng → Appointment/slot | Hủy hợp lệ hoặc ghi nhận slot đủ điều kiện từ hai nguồn mô phỏng | `POST /api/appointments/:id/cancel` (có) hoặc gọi nội bộ (đề xuất) | Lịch/slot và nguồn → slot `available`, thông tin thứ tự/đợt | Nếu hủy: lịch `cancelled`; không mở slot còn lịch hoạt động. AC-03-01/07, R-01, BR hủy |
| M2 | Waitlist → repositories | Sau commit, xét tập slot và ứng viên; công bố offer | Gọi nội bộ đề xuất | Slot đủ điều kiện, mục chờ, lịch hoạt động, lịch sử offer → offer thuộc đúng người | Slot vẫn `available`; mục `offered`, offer `pending`; xét sớm nhất, cùng giờ theo thứ tự ghi nhận; từng slot FIFO, đồng hạng theo thứ tự ghi nhận mục chờ. AC-03-02/03/08, R-02 |
| M3 | Patient → MedBook | Xem offer của mình | `GET /api/my-offers` (có) | Danh tính → offer của mình, hiệu lực và slot; trường hiển thị mở | Chỉ đọc; hạn T+60 từ lúc xuất hiện trong MedBook, cách xác định T cần xác nhận; AC-03-01/06, AC-04-10; Q05/Q07/Q09/R-03 |
| M4 | Patient → Waitlist → Appointment | Accept hợp lệ, đặt hoặc đổi đồng bộ | `POST /api/offers/:id/respond` (có; Extend) | Offer, action, danh tính → lịch mới `booked` | Offer `accepted`, mục chờ kết thúc, slot mới `booked`; nếu đổi, trong cùng giao dịch chỉ hủy lịch cũ/giải phóng slot cũ sau khi đặt mới thành công. AC-04-01/02/13, R-03, BR đặt/hủy |
| M5 | Staff → Appointment → điểm báo bác sĩ | Xác nhận lịch | `POST /api/appointments/:id/confirm` (có); điểm thông báo cần xác nhận | Lịch `booked`, staff → `confirmed`, nghĩa vụ báo bác sĩ | Không tự xác nhận ở M4. AC-04-03/08; Q09, BR xác nhận |

### Alternate / Exception Flow

| Step | Actor/Comp. | Action | API/Event | Input → Output chính | State / Truy vết |
|---|---|---|---|---|---|
| A1 | Waitlist / staff | Không có ứng viên; staff xem danh sách | Gọi nội bộ; `GET /api/waitlist` (có) | Slot, tập ứng viên → không tạo offer; danh sách theo quyền staff | Slot `available`; không thêm quyền thao tác. AC-03-04, AC-05-01–03, Q05/Q10/Q11 |
| A2 | Patient → Waitlist | Decline của chính mình | `POST /api/offers/:id/respond` (có) | Offer/action → không đặt; xét người tiếp nếu slot trống | `declined`; giữ mục chờ; không mời lại cùng người/slot/đợt. AC-04-05/09, R-02 |
| A3 | Waitlist API / sweep | Hết hạn và xét tiếp | Kiểm đồng bộ khi đọc/phản hồi; sweep nội bộ | T, thời điểm hiện tại → hết hiệu lực ngay tại T+60; từ chối phản hồi tại/sau mốc | `expired` khi ghi nhận, giữ mục chờ; xét tiếp nếu slot trống, loại người cùng slot/đợt. AC-04-06/09/10, R-02–03 |
| A4 | Booking / Waitlist | Slot được đặt trực tiếp hoặc phát sinh trùng giờ trước accept | `POST /api/appointments`; API phản hồi | Slot/lịch hiện tại → booking trực tiếp không bị giữ chỗ; accept không tạo lịch sai | Offer mất hiệu lực ngay khi slot bị đặt, không chờ sweep; giữ lịch cũ khi không đặt được slot mới. Hiển thị/mã lỗi mở. AC-03-05, AC-04-04/07/11, BR/R-03 |
| A5 | Waitlist / Appointment | Phản hồi lặp hoặc lỗi khi đổi | API phản hồi | Offer đã xử lý hoặc lỗi giao dịch → không giao dịch đặt/đổi mới, hoặc rollback đổi | Giữ lịch cũ, không tạo lịch mới khi lỗi; dạng phản hồi lặp còn mở. AC-04-12/13, R-03 |
| A6 | Auth / service | Chặn truy cập trái quyền | API xem/đáp offer, xác nhận, danh sách staff | Danh tính/role/chủ sở hữu → không đọc hoặc thay đổi trái quyền | Không tạo booking/xác nhận trái quyền. AC-03-06, AC-04-08, AC-05-03; Q05/BR |
| A7 | Patient → Waitlist | Rút mục của mình | Khả năng API mới, chưa chốt contract | Danh tính/mục chờ → rút mục theo Q02 | US-02/Q02; **Open Question R-04:** mục đang có offer, gồm tranh chấp rút với accept/expiry. Không chốt hiệu lực hay kết quả cho nhánh này. |
| A8 | MedBook/sweep | Điều phối lỗi sau commit mở slot | Gọi nội bộ và rà lại | Slot đã mở + dấu vết còn tồn → thử xét lại theo R-02 | Không đảo giao dịch đã commit; cần xác nhận dữ liệu phục hồi, độ trễ và rollback. R-01–03; thiết kế đề xuất, không thêm quy tắc nghiệp vụ. |

## 3. Data / State View

| Entity | Reuse / Extend / New | Ownership và Purpose | Hiện có → Đề xuất / Requirement hoặc Rule |
|---|---|---|---|
| `patients`, `users`, `doctors` | Reuse | Hồ sơ bệnh nhân, danh tính/role và danh mục bác sĩ thuộc module hiện có | Không thêm role; bác sĩ không đăng nhập. Q03/Q05/Q11, BR |
| `slots`, `appointments` | Reuse / Extend hành vi | Appointment/slot service là bên ghi nghiệp vụ | `available ↔ booked`; lịch `booked → confirmed` hoặc `booked/confirmed → cancelled`; `cancelled` là cuối. Giữ index một lịch hoạt động/slot; xác thực trùng giờ theo bệnh nhân. Đổi lịch nguyên tử; AC-04-01–04/07/13, BR/R-03 |
| `waitlist_entries` | Reuse / Extend | Waitlist sở hữu bệnh nhân/bác sĩ/khung giờ và tiến độ mục chờ | Checkout có `waiting/offered/booked/cancelled`. Dùng `waiting → offered → booked` khi thành công; decline/expiry trả về `waiting`; rút kết thúc mục theo Q02, ca đang có offer còn mở. Cần dữ liệu xác định lịch cũ cần thay; không mặc định thêm bảng. US-01/02, AC-04-01/02/05/06 |
| `waitlist_offers` | Reuse / Extend | Waitlist sở hữu offer, hạn và liên kết lịch mới | Checkout có `pending/accepted/declined/expired/failed`, thời điểm và index `pending` theo slot. Đề xuất biểu diễn mất hiệu lực ngay khi slot bị đặt bằng trạng thái/điều kiện hiện hữu nếu đủ; chưa thêm trạng thái hoặc chốt hiển thị. Rà `unique(entry_id,slot_id)` vì không phản ánh giới hạn theo cùng người và cùng đợt. AC-03-03/05, AC-04-05–12; R-02–03 |
| Dấu vết thứ tự/đợt và điều phối còn tồn | Extend dữ liệu, chưa chọn schema | Slot service ghi nhận mở slot; Waitlist đọc để xét/phục hồi | Cần khóa định danh đợt, thứ tự ghi nhận slot và dấu đã mời cùng người/slot/đợt. Không suy `slot.id` là thứ tự ghi nhận, không tạo entity mới nếu dữ liệu hiện có đủ. AC-03-08, AC-04-09; R-02 |

**Consistency / concurrency / idempotency — đề xuất kỹ thuật:** Mọi lối ghi booking dùng chung kiểm soát theo bệnh nhân/slot; chọn thứ tự khóa nhất quán và kiểm lại quyền, hiệu lực, slot và lịch trùng trong giao dịch. Đặt trực tiếp và accept tranh cùng slot phải cùng tuân index một lịch hoạt động/slot. Khi hai slot tranh cùng bệnh nhân, điều phối phải tuần tự hóa quyết định theo tập slot R-02 và bảo đảm tối đa một offer hiệu lực/bệnh nhân và/slot; index `pending` hiện tại không đủ một mình. Phản hồi lặp kiểm trạng thái offer dưới cùng kiểm soát giao dịch, không gọi lại đặt/đổi. Sweep và gọi đồng bộ tái xét phải đọc trạng thái mới và kiểm dấu vết cùng đợt trước khi sinh offer; không gia hạn T. AC-03-03/05/08, AC-04-04/07/09–13, R-02–03/BR.

## Human Checkpoint

Rà boundary, reuse và truy vết; xác nhận ranh giới sau commit, cách phục hồi khi mất điểm gọi và rollback còn offer, dữ liệu đợt/thứ tự, mốc kỹ thuật T, lịch cũ cần thay và hợp đồng rút đang có offer. Rà Q08–Q12: hiển thị/lỗi, báo bác sĩ, ngoại lệ, quyền/dữ liệu/retention/audit, chỉ số và ngưỡng vận hành. Kiểm chứng bằng race đặt trực tiếp–accept, hai slot–một bệnh nhân, mốc T+60, phản hồi lặp và lỗi giữa đổi lịch. Không chốt Open Question, không chấp nhận rủi ro production, không sửa mã, chưa làm Bước 5.
