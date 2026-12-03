# Development Context — CT-01: Waitlist → Offer → Booking (WB3 Activity 1 · Bước 1)

Tài liệu ngữ cảnh kỹ thuật cho task **CT-01**, chỉ tổng hợp thông tin liên quan trực tiếp đến phạm vi thực thi.
Nguồn chuẩn: `doc/specs/waitlist-feature.md`, `doc/backend-flows.md`, `doc/data-model.md`, `doc/prod.md`.

---

## 1. User Stories, Acceptance Criteria & Business Rules trong phạm vi

| Nhóm | Hạng mục áp dụng trực tiếp | Căn cứ |
|---|---|---|
| **Đăng ký & Xem Waitlist** | Patient đăng ký chờ theo bác sĩ, ngày, `fromTime < toTime` (`201`, status `waiting`); thiếu/sai input hoặc `fromTime >= toTime` (`400`); bác sĩ không tồn tại (`404`); staff gọi (`403`). Patient xem `GET /api/my-waitlist`; staff xem `GET /api/waitlist?doctorId=&date=`. | US-01, AC-01.1..01.4, Spec §5 |
| **Kích hoạt mời FIFO khi huỷ** | Chỉ kích hoạt trong **cùng transaction** khi **patient** chủ lịch huỷ (`POST /api/appointments/:id/cancel`); staff huỷ không kích hoạt. Chọn entry `waiting` cùng `doctor_id`, cùng `date`, `from_time <= slot.start_time < to_time`, chưa có offer cho `slot_id` (`unique(entry_id, slot_id)`), không có lịch hoạt động (`booked`/`confirmed`) giao nhau về giờ cùng ngày (bỏ qua nếu trùng), sắp xếp `created_at ASC, id ASC`. Tối đa 1 offer `pending` trên mỗi slot; chỉ mời khi slot `available`. Hạn `expires_at = offered_at + WAITLIST_OFFER_MINUTES` (mặc định 30 phút). | US-02, AC-02.1..02.5, BR-01..BR-06 |
| **Xem & Phản hồi lời mời** | `GET /api/my-offers` trả offer `pending` còn hạn (`expires_at > now()`) của chính patient. `POST /api/offers/:id/respond`: `action` sai → `400`; không tồn tại → `404`; offer của người khác → `403`; không còn `pending` → `409`; quá hạn → chuyển `expired`, trả `entry` về `waiting`, mời người kế tiếp, **commit rồi trả `409`**. | US-03, AC-03.2, AC-03.3, AC-03.5, BR-06 |
| **Accept / Conflict / Confirm** | Không giữ slot khi mời (slot có thể bị đặt trước). Khi `accept`: khoá dòng offer + slot, kiểm tra lại slot `available` và không trùng giờ với lịch `booked`/`confirmed` của bệnh nhân. Hợp lệ → tạo `appointments(status='booked', type='in_person')`, `slots.status='booked'`, `waitlist_offers.status='accepted'`, `waitlist_entries.status='booked'` trong 1 transaction (`200`). Slot mất `available` hoặc trùng giờ → offer thành `failed`, trả `entry` về `waiting`, **commit rồi trả `409`**. Lịch `booked` tạo ra được staff xác nhận bình thường bằng `POST /api/appointments/:id/confirm`; patient confirm `403`, lịch `cancelled` `409`. | US-03, US-04, AC-03.1, AC-03.4, AC-03.6, AC-04.1..04.3, BR-07, BR-08 |
| **Phi chức năng & An toàn** | Mọi ghi nhiều bước dùng 1 transaction; kiểm tra hạn bằng `now()` của DB; chống 2 accept/book cùng lúc trên cùng slot hoặc cùng bệnh nhân; không lộ dữ liệu bệnh nhân khác qua response/log; giữ nguyên toàn bộ test hồi quy. | NFR-01..NFR-08 |

---

## 2. Module & File hiện có cần Reuse / Extend / Tạo mới

| File | Hàm / Thành phần thật trong repo | Vai trò trong CT-01 | Căn cứ |
|---|---|---|---|
| `src/db/pool.js` | `pool`, `query(sql, params)`, `getClient()` | Reuse cho mọi truy vấn SQL và mở transaction (`BEGIN/COMMIT/ROLLBACK`) | Spec §1, §6 |
| `src/errors.js` | `httpError(statusCode, message)` | Reuse tại Service để ném lỗi kèm HTTP status và thông báo tiếng Việt | Spec §6 |
| `src/utils/validate.js` | `toInt(value, fallback)`, `required(value, name)` | Reuse để validate input đầu vào trước khi mượn connection | Spec §6 |
| `src/middleware/demoAuth.js` | `demoAuth(req, res, next)` | Reuse xác thực qua header `X-Demo-User-Id`, gán `req.user` (`id, role, patientId`) | Spec §1, `backend-flows.md` |
| `src/middleware/requireRole.js` | `requireRole(...roles)` | Reuse kiểm tra RBAC `patient` / `staff` ở Route | Spec §5, §6 |
| `src/repositories/slotRepository.js` | `findForUpdate(client, slotId)`, `updateStatus(client, slotId, status)` | Reuse trong `respondToOffer` (accept) để cập nhật `slots.status = 'booked'` | BR-08, `backend-flows.md` |
| `src/repositories/appointmentRepository.js` | `create(client, { patientId, slotId, type })`, `findDetailedById(id)`, `countActiveBySlot(slotId)` | Reuse tạo lịch `booked` (`type: "in_person"`) trong transaction và đọc lại DTO đầy đủ sau commit | BR-08, Spec §6 |
| `src/services/appointmentService.js` | `cancelAppointment({ appointmentId, user })` | **Extend**: sau khi cập nhật appointment `cancelled` và slot `available`, nếu `user.role === "patient"` thì gọi `waitlistService.offerNextForSlot(client, appointment.slot_id)` trong cùng transaction. Giữ nguyên chữ ký, response và mã lỗi cũ | BR-01, Spec §5, §6 |
| `src/db/migrate.js` | `migrate()` | **Extend**: thêm DDL idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE UNIQUE INDEX IF NOT EXISTS`) cho `waitlist_entries`, `waitlist_offers`, `one_pending_offer_per_slot` | Spec §4, §6 |
| `server.js` | `app`, `start()`, `if (require.main === module)` | **Extend**: mount `waitlistRoutes` dưới `/api`; khởi chạy `setInterval(() => waitlistService.expireOverdueOffers()...).unref()` trong `start()` (chỉ khi `require.main === module`) | Spec §6 |
| `src/repositories/waitlistRepository.js` | *(Mới)* | Chứa toàn bộ SQL cho waitlist/offer/doctorExists/overlap/lock; map `snake_case → camelCase`; không ném `httpError` | Spec §6 |
| `src/services/waitlistService.js` | *(Mới)* | Validate, quy tắc nghiệp vụ, transaction, `offerNextForSlot`, `respondToOffer`, `expireOverdueOffers` (exported) | Spec §6 |
| `src/routes/waitlist.routes.js` | *(Mới)* | 5 route mỏng dùng `demoAuth`, `requireRole`, gọi `waitlistService`, đẩy lỗi qua `next(error)` | Spec §5, §6 |
| `tests/waitlist.test.js` | *(Mới)* | Integration/behavior tests trên PostgreSQL thật; giữ nguyên `tests/regression-core.test.js` | NFR-05, Spec §6 |

---

## 3. Entity, DTO & State Machine

| Thực thể / DTO | Trường chính (`camelCase` API ↔ `snake_case` DB) | Vòng đời trạng thái & Ràng buộc | Căn cứ |
|---|---|---|---|
| **WaitlistEntry** (`waitlist_entries`) | `id`, `patientId`, `doctorId`, `date` (`YYYY-MM-DD`), `fromTime` (`HH:MI`), `toTime` (`HH:MI`), `status`, `createdAt` (+ `doctorName`, `specialization`, `room`; staff endpoint thêm `patientName`, `patientPhone`) | `waiting` → `offered` (khi được mời) → `booked` (khi accept thành công) hoặc quay về `waiting` (khi `declined`/`expired`/`failed`). `from_time < to_time`. Trạng thái `cancelled` có trong CHECK DB nhưng chưa dùng trong MVP | Spec §4, §5 |
| **WaitlistOffer** (`waitlist_offers`) | `id`, `entryId`, `slotId`, `patientId`, `status`, `offeredAt` (ISO timestamp), `expiresAt` (ISO timestamp), `respondedAt`, `appointmentId`, + thông tin slot (`doctorId`, `doctorName`, `specialization`, `room`, `date`, `startTime`, `endTime`, `slotStatus`) | `pending` → `accepted` / `declined` / `expired` / `failed`. `unique(entry_id, slot_id)` ngăn mời lại cùng slot; partial unique index `one_pending_offer_per_slot` bảo đảm tối đa 1 `pending`/slot | Spec §4, §5, BR-05 |
| **Respond Output DTO** (`POST /api/offers/:id/respond`) | `decline`: object offer (`status: "declined"`). `accept`: `{ ...offer, appointment }` (`offer.status: "accepted"`, `offer.appointmentId`, `appointment.status: "booked"`, `appointment.type: "in_person"`) | Luôn đọc lại dữ liệu sau khi transaction đã `COMMIT` | Spec §5, §6, BR-08 |

---

## 4. Coding Conventions & Constraints

| Quy tắc / Ràng buộc | Mô tả chi tiết | Căn cứ |
|---|---|---|
| **Kiến trúc 3 tầng nghiêm ngặt** | Route → Service → Repository → `pool.js`. Route không chứa SQL/business `if`; Service không chạm `req`/`res` và không viết SQL thô; Repository không ném `httpError` và luôn map `camelCase`. | Spec §6, `backend-flows.md`, ADR-006 |
| **Không ORM, SQL thuần `pg`** | Dùng parameterized query (`$1`, `$2`...); format `date`/`time` bằng `to_char` để tránh lệch múi giờ JS `Date` của `node-postgres`; timestamp `offered_at`/`expires_at` giữ `timestamptz` để chính xác khi so sánh hạn. | Spec §1, ADR-001 |
| **Validation & Transaction Boundary** | Validate đầu vào (thiếu field, kiểu số, format ngày `YYYY-MM-DD`, giờ `HH:MM`, `fromTime < toTime`, `action`) trước khi gọi `getClient()`. Dữ liệu trả về đọc lại sau `COMMIT`. | Spec §6, ADR-004 |
| **Định dạng API & Lỗi** | Thành công: `{ data: ... }`. Lỗi: `{ error: "<Thông báo tiếng Việt>" }`. Dùng `httpError(status, message)`. | Spec §5, §6 |
| **Style & Lint** | CommonJS, double quotes, 2 spaces, bắt buộc `;` (`eslint .` pass), không log PII (tên/SĐT/email bệnh nhân). | `.eslintrc.json`, NFR-08 |
| **Bảo vệ Regression** | Không sửa `tests/regression-core.test.js`, không thay đổi hợp đồng/lỗi các API hiện hữu, không tự thêm Business Rule cho các Open Questions (OQ-01..OQ-06). | NFR-05, Spec §6, §8 |

---

## 5. Rủi ro kỹ thuật & Biện pháp kiểm soát

| Rủi ro | Cơ chế xảy ra | Biện pháp thiết kế trong CT-01 | Căn cứ |
|---|---|---|---|
| **Race condition 2 accept / accept vs book cùng slot** | Hai request cùng đọc `slot.status = 'available'` trước khi ghi, gây double-booking hoặc lỗi 500 từ `one_active_appointment_per_slot`. | Khoá dòng `slots(slot_id)` bằng `FOR UPDATE` trước khi kiểm tra/đặt; giữ partial unique index ở DB; người thua mark offer `failed` (hoặc 409 với `bookAppointment`). | NFR-02, BR-07, Activity2-Step5 R01 |
| **Race condition cùng bệnh nhân accept 2 offer khác slot nhưng trùng giờ** | Hai request khoá 2 `slot_id` khác nhau song song nên đều không thấy lịch trùng chưa commit của nhau. | Khi `action === "accept"`, khoá dòng `patients(patientId)` (`FOR UPDATE`) **trước** khi khoá `slots(slot_id)`, tuần tự hoá các lượt accept của cùng bệnh nhân. | BR-04, AC-03.6, Activity2-Step5 R06 |
| **Deadlock giữa `cancelAppointment`, `respondToOffer`, `expireOverdueOffers`** | Khoá `waitlist_offers` rồi `slots` ở luồng này nhưng khoá `slots` rồi `waitlist_offers` ở luồng khác (AB-BA deadlock). | Chuẩn hoá thứ tự khoá toàn cục theo DAG: `patients` → `appointments` → `slots` → `waitlist_offers` → `waitlist_entries`. Với `respondToOffer`/`expireOverdueOffers`, tra `slot_id` trước không khoá rồi mới `BEGIN` và khoá `slots(slot_id)` trước `waitlist_offers(id)`. Trong `offerNextForSlot`, chọn ứng viên dùng `FOR UPDATE OF we SKIP LOCKED`. | NFR-01, NFR-02 |
| **Rollback làm mất trạng thái `expired` / `failed` khi trả 409** | Ném `httpError(409, ...)` bên trong khối `try { BEGIN ... COMMIT } catch { ROLLBACK }`. | Khi offer chuyển `expired` hoặc `failed`, cập nhật trạng thái + `offerNextForSlot`, gán biến lỗi, chạy `COMMIT`, đóng kết nối, **sau đó** mới `throw` lỗi 409. | AC-03.3, AC-03.4, AC-03.6 |
| **Chặn `one_pending_offer_per_slot` do offer quá hạn chưa kịp sweep** | Slot từng có offer đã hết hạn (chưa chạy sweep), sau đó slot được đặt và huỷ lại trong khi offer cũ vẫn `pending`. | Trong `offerNextForSlot`, kiểm tra pending offer của `slot_id`: nếu còn hạn (`expires_at > now()`) thì dừng không tạo mới; nếu đã quá hạn (`expires_at <= now()`) thì chuyển `expired` + trả entry về `waiting` trước khi mời tiếp. | BR-05, BR-06 |
| **Sai lệch overlap giờ & múi giờ `DATE` trong `pg`** | So sánh `<=`/`>=` khiến 08:00–08:30 bị coi là trùng với 08:30–09:00; hoặc `pg` parse `DATE` thành `Date` local làm lệch ngày khi truyền lại vào query. | Công thức giao nhau chuẩn nửa mở `[start, end)`: `s2.start_time < $slotEndTime AND s2.end_time > $slotStartTime` trên cùng `s2.date = $slotDate` và `a.status IN ('booked', 'confirmed')`. Đọc `date`/`time` từ DB qua `to_char` và cast rõ `::date`, `::time`. | BR-04, AC-02.5 |

---

## 6. Assumptions & Điểm cần xác nhận (Open Items)

| Hạng mục | Giả định áp dụng khi code | Trạng thái xác nhận | Căn cứ |
|---|---|---|---|
| **Cấu trúc JSON khi `accept` offer** | `decline` trả `{ data: offer }`; `accept` trả `{ data: { ...offer, appointment } }` (nhất quán `data` luôn là object offer kèm `appointment` khi accept). | Cần lead xác nhận khớp kỳ vọng UI/QA | Spec §5 |
| **Trạng thái `entry` sau khi offer `failed`** | Khi offer chuyển `failed` (AC-03.4, AC-03.6), trả `waitlist_entries.status` từ `offered` về `waiting` (cùng slot không mời lại được nhờ `unique(entry_id, slot_id)`) để không kẹt đơn chờ vĩnh viễn. | Cần lead xác nhận | AC-03.4, AC-03.6, Spec §4 |
| **Mời người kế tiếp khi `failed` vì trùng giờ** | Với AC-03.6 (bệnh nhân accept bị trùng giờ, slot vẫn `available`), gọi `offerNextForSlot(client, slotId)` sau khi mark offer `failed` để không bỏ lỡ slot trống. | Cần lead xác nhận | AC-03.6, BR-05 |
| **Mốc hết hạn chính xác & `respondedAt`** | Coi `expires_at <= now()` là hết hạn. `expired` giữ `responded_at = NULL`; `accepted`/`declined`/`failed` ghi `responded_at = now()`. | Cần lead xác nhận | BR-06, AC-03.3, Activity2-Step5 R03 |
| **Độ ưu tiên lỗi ở `/offers/:id/respond`** | Kiểm tra theo thứ tự: `400` (action/input) → `404` (không thấy offer) → `403` (không phải chủ offer) → `409` (không còn `pending` / hết hạn / mất slot / trùng giờ). | Cần lead xác nhận | AC-03.5, NFR-04 |
| **Phạm vi Open Questions (OQ-01..06)** | Không tự ý thêm chặn đăng ký trùng, API rút tên, đổi lịch cũ khi accept, hoặc kích hoạt khi staff huỷ. | Đã chốt trong Spec §8 (không tự quyết) | Spec §1, §8 |
