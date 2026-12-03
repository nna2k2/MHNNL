# Coding Log — CT-01: Waitlist → Offer → Booking (WB3 Activity 1 · Bước 2)

## 1. Thông tin Task & Thành phần Reuse / Thay đổi

- **Task:** **CT-01** — Backend slice "Waitlist → Offer → Booking" (MVP).

**Thành phần reuse nguyên trạng:** `src/db/pool.js` (`query`, `getClient`), `src/errors.js` (`httpError`), `src/utils/validate.js` (`toInt`, `required`), `src/middleware/demoAuth.js` (`demoAuth`), `src/middleware/requireRole.js` (`requireRole`), `src/repositories/slotRepository.js` (`updateStatus`), `src/repositories/appointmentRepository.js` (`create`, `findDetailedById`).

- **Tóm tắt BR sẽ hiện thực:** `BR-01`..`BR-08` và `NFR-01`..`NFR-08` theo `doc/specs/waitlist-feature.md`.



## 2. Danh sách File đã Tạo / Sửa


| File                                     | Loại | Nội dung thực hiện                                                                                                                                                                                                                           |
| ---------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/db/migrate.js`                      | Sửa  | Thêm idempotent DDL tạo `waitlist_entries`, `waitlist_offers`, partial unique index `one_pending_offer_per_slot`.                                                                                                                            |
| `src/repositories/waitlistRepository.js` | Mới  | Chứa toàn bộ truy vấn SQL cho waitlist/offer, kiểm tra bác sĩ tồn tại, kiểm tra lịch trùng giờ, khoá dòng `FOR UPDATE`, chọn ứng viên FIFO `FOR UPDATE OF we SKIP LOCKED`, ánh xạ `snake_case → camelCase`, không ném `httpError`.           |
| `src/services/waitlistService.js`        | Mới  | Hiện thực `registerWaitlist`, `listMyWaitlist`, `listWaitlistForStaff`, `listMyOffers`, `offerNextForSlot`, `respondToOffer`, `expireOverdueOffers` (exported).                                                                              |
| `src/routes/waitlist.routes.js`          | Mới  | Định nghĩa 5 endpoint mỏng gắn `demoAuth` + `requireRole`, chuyển lỗi qua `next(error)`.                                                                                                                                                     |
| `src/services/appointmentService.js`     | Sửa  | Trong `cancelAppointment`, sau khi huỷ lịch và mở lại slot, chỉ khi `user.role === "patient"` thì gọi `waitlistService.offerNextForSlot(client, appointment.slot_id)` trong cùng transaction. Không thay đổi chữ ký, response hay mã lỗi cũ. |
| `server.js`                              | Sửa  | Mount `waitlistRoutes` dưới `/api`; khởi động sweep `setInterval(() => waitlistService.expireOverdueOffers()...).unref()` bên trong `start()` (chỉ chạy khi `require.main === module`).                                                      |




## 3. Business Rules đã Hiện thực


| Rule      | Cách hiện thực trong code                                                                                                                                                                                                                                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-01** | `appointmentService.cancelAppointment` chỉ gọi `waitlistService.offerNextForSlot` khi `user.role === "patient"`; staff huỷ không kích hoạt.                                                                                                                                                                                                                       |
| **BR-02** | `findNextCandidateForUpdate` lọc `we.doctor_id = slot.doctorId`, `we.date = slot.date`, `we.from_time <= slot.startTime AND slot.startTime < we.to_time`.                                                                                                                                                                                                         |
| **BR-03** | Lọc `we.status = 'waiting'`, sắp xếp `ORDER BY we.created_at ASC, we.id ASC`, đồng hạng lấy `id` nhỏ hơn.                                                                                                                                                                                                                                                         |
| **BR-04** | Trong `findNextCandidateForUpdate` và `hasPatientOverlappingAppointment`: loại/từ chối nếu bệnh nhân có lịch `booked`/`confirmed` cùng ngày thoả `s.start_time < slot.endTime AND s.end_time > slot.startTime`.                                                                                                                                                   |
| **BR-05** | `offerNextForSlot` kiểm tra `slot.status === 'available'`, không có active appointment và không có offer `pending` còn hạn trên `slot_id`; DB có thêm `one_pending_offer_per_slot`.                                                                                                                                                                               |
| **BR-06** | `createOffer` ghi `offered_at = now()`, `expires_at = now() + (WAITLIST_OFFER_MINUTES * interval '1 minute')` (mặc định 30). `respondToOffer` kiểm tra `expires_at <= now()` bằng đồng hồ DB; `expireOverdueOffers` sweep các offer quá hạn.                                                                                                                      |
| **BR-07** | Tạo offer không đổi `slots.status` (`available`). Khi `accept`, khoá `slots(slot_id)` `FOR UPDATE`, kiểm tra lại `slot.status === 'available'` và chưa có active appointment.                                                                                                                                                                                     |
| **BR-08** | `accept` hợp lệ: cập nhật `slots.status = 'booked'`, tạo `appointments(status='booked', type='in_person')`, cập nhật offer `accepted` (`responded_at = now()`, `appointment_id`), cập nhật entry `booked` trong cùng transaction; `decline`/`expired` trả entry về `waiting` (cùng slot không mời lại nhờ `unique(entry_id, slot_id)`) và gọi `offerNextForSlot`. |




## 4. Quyết định kỹ thuật quan trọng

1. **Không để rollback làm mất chuyển trạng thái** `expired` **/** `failed` **khi trả 409:**
  - Trong `respondToOffer`, không ném `httpError(409, ...)` trực tiếp bên trong `try` đối với nhánh chuyển `expired` (AC-03.3) và `failed` (AC-03.4, AC-03.6). Thay vào đó, cập nhật DB (cùng `offerNextForSlot` nếu cần), lưu lỗi vào biến `outcomeError`, chạy `await client.query("commit")`, giải phóng `client`, và **sau khi commit thành công** mới `throw outcomeError`.
2. **Thứ tự khoá toàn cục chống Deadlock (**`patients` **→** `appointments` **→** `slots` **→** `waitlist_offers` **→** `waitlist_entries`**):**
  - Trong `respondToOffer`, đọc `slotId`, `status`, `patientId` trước qua `findOfferMeta(offerId)` để từ chối sớm request sai quyền (`403`) hoặc đã kết thúc (`409`) mà không chiếm khoá dòng slot của người khác; khi mở transaction với `action === "accept"`, khoá `patients(patientId)` trước (chống 2 accept song song của cùng bệnh nhân trên 2 slot trùng giờ), sau đó khoá `slots(slotId)` (`FOR UPDATE`), rồi mới khoá `waitlist_offers` + `waitlist_entries` (`FOR UPDATE OF wo, we`).
  - `expireOverdueOffers` xử lý từng offer quá hạn trong transaction riêng với cùng thứ tự `slots` → `waitlist_offers` → `waitlist_entries`.
  - `findNextCandidateForUpdate` dùng `FOR UPDATE OF we SKIP LOCKED` để không bị tắc/hụt ứng viên khi 2 slot huỷ đồng thời.
3. **Tránh lệch múi giờ** `DATE` **trong** `node-postgres`**:**
  - Dùng `to_char(date, 'YYYY-MM-DD')` và `to_char(time, 'HH24:MI:SS')` kèm cast `::date`, `::time` trong SQL; giữ `offered_at`, `expires_at` là `timestamptz` để trả ISO-8601 chính xác.



## 5. Giả định đã áp dụng

- `POST /api/offers/:id/respond` khi `accept` trả `{ data: { ...offer, appointment } }`; khi `decline` trả `{ data: offer }`.
- Khi offer chuyển `failed` (AC-03.4, AC-03.6), `waitlist_entries.status` được trả về `waiting` (không mời lại slot đó nhờ `unique(entry_id, slot_id)`); riêng AC-03.6 (slot vẫn `available`) hệ thống tiếp tục gọi `offerNextForSlot`.
- Mốc hết hạn là `expires_at <= now()`; offer `expired` giữ `responded_at = NULL`, còn `accepted`/`declined`/`failed` ghi `responded_at = now()`.
- Không sửa `src/db/seed.js` vì `resetData()` đã dùng `TRUNCATE ... RESTART IDENTITY CASCADE` (sẽ xác minh hành vi cascade reset sequence trong bước test).



## 6. Phần chưa làm (ngoài phạm vi CT-01)

- Giao diện người dùng (UI) cho waitlist & in-app offers (`CT-02`).
- Kênh thông báo ngoài ứng dụng SMS/Email/Push, retry/escalation và thông báo bác sĩ (`CT-03`).
- Rút tên waitlist, chống đăng ký trùng, ưu tiên ngoài FIFO, đổi lịch cũ sang slot mới, kích hoạt khi staff/bác sĩ đổi lịch (`CT-04` / OQ-01..06).

