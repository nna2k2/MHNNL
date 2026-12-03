# Unit / Behavior Test Report — CT-01: Waitlist → Offer → Booking (WB3 Activity 1 · Bước 3)

## 1. Môi trường & Cách thức Kiểm thử
- **File test mới:** `tests/waitlist.test.js` (không sửa `tests/regression-core.test.js`).
- **Cách khởi tạo:** giống hệt bộ regression (`migrateAndSeed({ reset: true })` trong `before` và `beforeEach`, `app.listen(0)`, xác thực qua header `X-Demo-User-Id` với các user seed: user 1/`patientId 1` giữ slot 2 `booked` ở appointment 1, user 2 `staff`, user 3/`patientId 2`, user 4/`patientId 3`, user 5/`patientId 4`).
- **Dependency:** Chạy toàn bộ qua HTTP (`fetch`) vào Express app kết nối **PostgreSQL thật** (Docker container cổng `55432`) — **không mock** DB/service. Kiểm tra quá hạn dùng cả cập nhật `expires_at` trong DB lẫn cấu hình `WAITLIST_OFFER_MINUTES`.

---

## 2. Danh sách Kịch bản Kiểm thử (`tests/waitlist.test.js`)

| # | Tên Test Case | Scenario | AC / BR | Expected | Dependency | Kết quả |
|---|---|---|---|---|---|---|
| 1 | `AC-01.1: patient can register waitlist entry and read own waitlist` | Patient 2 đăng ký waitlist và đọc `GET /api/my-waitlist`; Patient 3 đọc danh sách của mình | AC-01.1, NFR-04 | `201`, status `waiting`, khớp dữ liệu; chỉ patient chủ sở hữu thấy entry | PostgreSQL thật | PASS |
| 2 | `AC-01.2: missing fields, invalid format, or fromTime >= toTime returns 400` | Thiếu field, sai `doctorId`, sai `date` (`2026-02-30`), sai `fromTime`, `fromTime == toTime`, `fromTime > toTime` | AC-01.2 | Đều trả `400` | PostgreSQL thật | PASS |
| 3 | `AC-01.3: registering waitlist for non-existent doctor returns 404` | `doctorId = 9999` không tồn tại | AC-01.3 | `404` `"Không tìm thấy bác sĩ"` | PostgreSQL thật | PASS |
| 4 | `AC-01.4 & RBAC: staff blocked from patient waitlist endpoints; patient blocked from GET /api/waitlist` | Staff gọi 4 API của patient; patient gọi `GET /api/waitlist` | AC-01.4, Spec §5 | Đều trả `403` | PostgreSQL thật | PASS |
| 5 | `Staff GET /api/waitlist lists entries and filters by doctorId and date` | Staff xem toàn bộ, lọc `?doctorId`, `?date`, truyền param sai | Spec §5 | `200` đúng tập lọc; param sai trả `400` | PostgreSQL thật | PASS |
| 6 | `AC-02.1: patient cancel triggers exactly one pending FIFO offer with 30-min expiry` | 2 entry phù hợp đăng ký lần lượt; Patient 1 huỷ appointment 1 | AC-02.1, BR-02, BR-03, BR-05, BR-06 | Chỉ người đăng ký trước nhận 1 offer `pending`, `expiresAt - offeredAt = 30m`, entry `offered`; người sau vẫn `waiting` | PostgreSQL thật | PASS |
| 7 | `BR-02 boundary: from_time <= start_time < to_time excludes to_time == start_time` | Entry có `toTime = 08:30` vs `fromTime = 08:30` cho slot `08:30-09:00` | BR-02 | Bỏ qua `toTime == startTime`, mời entry `fromTime == startTime` | PostgreSQL thật | PASS |
| 8 | `AC-02.3: no matching candidates creates zero offers` | Chỉ có waitlist cho bác sĩ khác khi patient huỷ | AC-02.3 | `200` huỷ thành công, `0` dòng trong `waitlist_offers` | PostgreSQL thật | PASS |
| 9 | `AC-02.4: staff cancelling appointment does NOT trigger waitlist offer` | Staff huỷ appointment 1 dù có waitlist phù hợp | AC-02.4, BR-01 | `200` huỷ thành công, `0` offer tạo ra, entry giữ `waiting` | PostgreSQL thật | PASS |
| 10 | `AC-02.5: candidate with overlapping active appointment is skipped in favor of next candidate` | Ứng viên 1 đã có lịch `08:45-09:15`; slot huỷ `08:30-09:00` | AC-02.5, BR-04 | Bỏ qua ứng viên 1 (vẫn `waiting`), mời ứng viên 2 | PostgreSQL thật | PASS |
| 11 | `AC-03.1 & US-04 (AC-04.1..04.3): accept offer creates booked in_person appointment and staff confirms it` | Accept offer hợp lệ → kiểm tra appointment & confirm bởi patient/staff/sau huỷ | AC-03.1, AC-04.1..04.3, BR-08 | `200` tạo `booked`/`in_person`, slot `booked`, entry `booked`; patient confirm `403`, staff confirm `200` (`confirmed`), confirm lịch đã huỷ `409` | PostgreSQL thật | PASS |
| 12 | `AC-03.2 & AC-02.2: decline returns entry to waiting, invites next, and never re-offers same slot` | Decline offer 1 → mời ứng viên 2 → ứng viên 2 decline | AC-03.2, AC-02.2 | Offer `declined`, entry về `waiting`, mời người kế tiếp; không mời lại ứng viên 1 cho cùng slot 2 | PostgreSQL thật | PASS |
| 13 | `AC-03.3: responding after deadline persists expired status, returns 409, and invites next candidate` | Cập nhật `expires_at < now()`, gọi `GET /api/my-offers`, sau đó gọi `accept` và `decline` quá hạn | AC-03.3, BR-06, NFR-03, NFR-04 | `GET /api/my-offers` không trả offer hết hạn; `respond` trả `409`, DB vẫn commit `expired`, trả entry về `waiting` và mời người kế tiếp; response không chứa `patientPhone`/`patientName` | PostgreSQL thật | PASS |
| 14 | `AC-03.4: accepting offer when slot was already booked returns 409 and marks offer failed` | Slot 2 bị patient 4 đặt thẳng trước khi patient 2 kịp accept | AC-03.4, BR-07 | `409`, offer thành `failed`, entry về `waiting`, chỉ có 1 active appointment trên slot 2 | PostgreSQL thật | PASS |
| 15 | `AC-03.5: wrong owner (403), non-pending offer (409), missing offer (404), invalid action (400)` | Kiểm tra thiếu `action`, `action` sai, offer không tồn tại, sai chủ sở hữu, đã xử lý | AC-03.5 | Trả đúng `400` (`"Thiếu action"` / `"Hành động không hợp lệ"`), `404`, `403`, `409` | PostgreSQL thật | PASS |
| 16 | `AC-03.6: accepting offer when patient acquired overlapping appointment returns 409, marks failed, and offers next` | Sau khi nhận offer, patient đặt thêm lịch trùng giờ ở bác sĩ 2 rồi mới accept | AC-03.6, BR-04 | `409`, offer thành `failed`, slot 2 vẫn `available` và mời ứng viên kế tiếp | PostgreSQL thật | PASS |
| 17 | `Concurrency: parallel accept vs normal booking on same slot produces at most one active appointment` | `Promise.all` giữa `accept` offer và `POST /api/appointments` trên slot 2 | NFR-02, BR-07 | Đúng 1 thành công (`200` hoặc `201`) và 1 `409`, chỉ có 1 active appointment | PostgreSQL thật | PASS |
| 18 | `Concurrency: parallel accept by same patient on two overlapping offers creates at most one appointment` | `Promise.all` của cùng 1 bệnh nhân accept 2 offer khác slot nhưng cùng giờ `08:30-09:00` | BR-04, NFR-02 | Đúng `[200, 409]` | PostgreSQL thật | PASS |
| 19 | `Concurrency: parallel accept on two offers for same slot (declined vs pending) creates at most one appointment` | `Promise.all` accept vào 2 offer khác nhau trên cùng slot 2 (offer 1 đã `declined`, offer 2 `pending`) | NFR-02 | Đúng `[200, 409]`, chỉ có 1 active appointment trên slot 2 | PostgreSQL thật | PASS |
| 20 | `Sweep expireOverdueOffers marks overdue offers expired, restores entry, and invites next candidate` | Đặt `WAITLIST_OFFER_MINUTES="15"` kiểm chứng TTL cấu hình, cập nhật `expires_at` quá khứ trong DB rồi gọi trực tiếp `expireOverdueOffers()` 2 lần | BR-06, NFR-07, Spec §6 | Lần 1: `{ expiredCount: 1, reofferedCount: 1 }`, offer 1 `expired`, offer 2 tạo cho ứng viên kế; lần 2: `{ expiredCount: 0, reofferedCount: 0 }` | PostgreSQL thật | PASS |

---

## 3. Kết quả Chạy Toàn Bộ (`npm test`)
- Lệnh chạy: `npm test` (`node --test --test-concurrency=1 tests/*.test.js`) và `npm run lint` (`eslint .`).
- **Tổng số test:** `67` (gồm `47` test regression trong `tests/regression-core.test.js` + `20` test mới trong `tests/waitlist.test.js`).
- **Pass:** `67` · **Fail:** `0` · **Cancelled/Skipped:** `0`.
- **Linter (`npm run lint`):** Exit code `0` (không lỗi).

---

## 4. Các trường hợp chưa kiểm thử & Hạn chế
1. **Hai offer cùng ở trạng thái `pending` trên cùng một slot rồi accept song song:** Không thể dựng qua luồng hợp lệ mà không phá vỡ ràng buộc DB vì partial unique index `one_pending_offer_per_slot` chỉ cho phép tối đa 1 offer `pending` cho mỗi `slot_id`. Thay vào đó đã kiểm thử tương đương: (a) `accept` song song với `POST /api/appointments` cùng slot, (b) `accept` song song trên 2 offer khác nhau cùng slot (1 `declined` + 1 `pending`), và (c) `accept` song song của cùng bệnh nhân trên 2 slot trùng giờ.
2. **Timer `setInterval(...).unref()` trong `server.js` khi chạy tiến trình độc lập:** Chưa spawn process `node server.js` riêng để test timer nền end-to-end trong suite; mới test trực tiếp hàm `expireOverdueOffers()` (đúng cơ chế mà `setInterval` gọi).
3. **Kiểm thử hiệu năng NFR-06 (< 500ms trên dữ liệu seed):** Chưa tách benchmark riêng, tuy nhiên quan sát thời gian chạy từng test HTTP end-to-end trên seed đều nằm trong khoảng ~210–510ms (bao gồm cả `migrateAndSeed({ reset: true })` ở `beforeEach`).
4. **Thông báo bác sĩ sau `confirm` và UI (`CT-02`, `CT-03`):** Chưa kiểm thử vì ngoài phạm vi `CT-01`.
