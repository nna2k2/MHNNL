# Test Execution Report — Waitlist → Offer → Booking (WB3 Activity 2 · Bước 2)

## 1. Thông tin thực thi & Môi trường

- **Thời điểm chạy thật:** 2026-12-02 (PostgreSQL 16 Docker `medbook-case-study-base-db-1`, cổng `55432`, trạng thái `healthy`).
- **Bộ test QA (Black-box HTTP + DB integration):** `Day03/activity2-qa/tests/qa-waitlist-api.test.js` (thiết kế độc lập theo `doc/specs/waitlist-feature.md`, không sửa source code sản phẩm).
- **Lệnh thực thi bộ QA:**
  `node --test --test-concurrency=1 Day03/activity2-qa/tests/qa-waitlist-api.test.js`
- **Lệnh thực thi hồi quy & lint:**
  `npm test` (`node --test --test-concurrency=1 tests/*.test.js`) và `npm run lint` (`eslint .`).

---

## 2. Tổng hợp kết quả chạy thật (Raw CLI Output)

### 2.1. Kết quả bộ test QA (`Day03/activity2-qa/tests/qa-waitlist-api.test.js`)
Trích số liệu thực tế từ `node --test`:
```text
1..18
# tests 18
# suites 0
# pass 16
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9071.7235
```
**Phân loại theo quy tắc đánh giá:**
- **Kịch bản kiểm chứng theo Spec / Correctness (17 test):** `15 PASS` · `2 FAIL` (`QA-11`, `QA-16`).
- **Kịch bản Characterization — Chưa có Spec (1 test: `QA-15` / `LR-01`):** `Observed Behavior` (runner hiển thị `ok 15` để ghi nhận log quan sát thực tế, **không tính là Pass/Fail đạt spec**).

### 2.2. Kết quả bộ test hồi quy & lint (`npm test` và `npm run lint`)
Trích số liệu thực tế từ `npm test`:
```text
1..67
# tests 67
# suites 0
# pass 67
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 15354.5372
```
- `tests/regression-core.test.js`: **47 / 47 PASS** (hồi quy các API cũ: health, demo auth, bác sĩ, chuyên khoa, slot, đặt/xác nhận/huỷ lịch).
- `tests/waitlist.test.js` (bộ test của Dev): **20 / 20 PASS**.
- `npm run lint` (`eslint .`): **PASS** (exit code `0`, 0 lỗi/cảnh báo).

---

## 3. Danh sách kịch bản & Kết quả chi tiết (`qa-waitlist-api.test.js`)

| ID | Tên Kịch Bản | BR / AC / NFR | Thời gian (ms) | Kết quả thực | Ghi chú |
|---|---|---|---|---|---|
| **QA-01** | Luồng đầu-cuối: đăng ký waitlist → patient huỷ → FIFO offer → accept → staff confirm (+ chặn patient confirm & confirm lịch đã huỷ) | BR-01..03, BR-05..08; AC-01.1, AC-02.1, AC-03.1, AC-04.1..04.3 | 919.4 | **PASS** | Đủ luồng E2E qua HTTP |
| **QA-02** | Biên khớp khung giờ (`from_time <= start_time < to_time`), đồng hạng `created_at` giải quyết bằng `id ASC`, và 0 offer khi không có ứng viên khớp | BR-02, BR-03; AC-02.1, AC-02.3 | 533.5 | **PASS** | Đã xác minh biên `toTime == startTime` bị loại, `fromTime == startTime` được chọn |
| **QA-03** | Xem `my-waitlist`, lọc staff `GET /api/waitlist` (`?doctorId`, `?date`, kết hợp) và kiểm tra không lộ PII bệnh nhân khác ở response patient | Spec §5; NFR-04 | 352.7 | **PASS** | Không chứa `patientName`/`patientPhone` của người huỷ hoặc người chờ khác |
| **QA-04** | Từ chối (`decline`) → entry về `waiting`, mời người kế tiếp, không mời lại chính entry đó cho cùng slot | BR-05, BR-08; AC-02.2, AC-03.2 | 372.6 | **PASS** | Đảm bảo bởi `unique(entry_id, slot_id)` |
| **QA-05** | Hết hạn qua API respond (ép `expires_at < now()` trong DB): ẩn khỏi `my-offers`, `accept`/`decline` trả `409`, lưu `expired`, mời người kế | BR-06, BR-08; AC-03.3, AC-02.2; NFR-01, NFR-03 | 394.6 | **PASS** | `responded_at` giữ `NULL`, transaction commit trước khi trả `409` |
| **QA-06** | Hết hạn qua sweep `expireOverdueOffers()` & cấu hình `WAITLIST_OFFER_MINUTES="10"` | BR-06, BR-08; AC-02.2; NFR-07 | 326.6 | **PASS** | TTL đo được đúng 10 phút; sweep lần 1 `{expiredCount: 1, reofferedCount: 1}`, lần 2 `{0, 0}` |
| **QA-07** | Slot bị đặt trực tiếp (`POST /api/appointments`) trước khi `accept` → `409`, offer thành `failed`, entry về `waiting` | BR-07; AC-03.4 | 306.2 | **PASS** | Chỉ có 1 lịch active trên slot 2 |
| **QA-08** | Lịch trùng giờ: bỏ qua ứng viên trùng khi mời (liền kề `08:00-08:30` không bị coi là trùng), và `409` + offer `failed` + mời người kế khi trùng giờ lúc `accept` | BR-04; AC-02.5, AC-03.6 | 731.0 | **PASS** | Khớp cả lúc tuyển chọn và lúc chấp nhận |
| **QA-09** | Phân quyền & xác thực: `401` thiếu/sai header, `403` RBAC patient/staff trên 5 endpoint, `403` khi patient khác phản hồi offer (kể cả sau khi kết thúc) | AC-01.4, AC-03.5; Spec §5; NFR-04 | 332.3 | **PASS** | Chủ sở hữu được kiểm tra trước trạng thái `409` |
| **QA-10** | Validation input: thiếu trường, ngày/giờ sai, `fromTime >= toTime`, `doctorId` không phải số/`0`/âm/thập phân, bác sĩ `404`, `action` thiếu/sai, `:id` không tồn tại/không phải số `404`, offer không còn `pending` `409` | AC-01.2, AC-01.3, AC-03.5; Spec §5 | 479.7 | **PASS** | Lưu ý: `:id` không phải số ở `/offers/:id/respond` trả `404` (khớp `api-specification.md`) |
| **QA-11** | Biên ID số nguyên dương vượt ngưỡng INT32 (`9999999999`) cho `doctorId` và `offerId` | AC-01.2, AC-01.3, AC-03.5; Spec §5 | 255.4 | **FAIL** | **DEF-02**: Cả 3 API đều trả HTTP `500` do PostgreSQL lỗi tràn `integer` |
| **QA-12** | Staff huỷ lịch `booked` và `confirmed` không kích hoạt waitlist offer | BR-01; AC-02.4 | 320.7 | **PASS** | 0 offer tạo ra, các entry giữ `waiting` |
| **QA-13** | Race condition: `accept` vs `POST /api/appointments` song song, 2 `accept` song song trên cùng `offerId`, cùng bệnh nhân `accept` song song 2 offer trùng giờ | BR-04, BR-07; NFR-01, NFR-02 | 1057.5 | **PASS** | Đều cho đúng 1 thành công và 1 `409`, không double-book |
| **QA-14** | Race condition: huỷ song song trên cùng appointment và huỷ song song 2 appointment khác nhau cùng khớp 1 waitlist | BR-05; NFR-01, NFR-02 | 594.2 | **PASS** | Cùng lịch → `[200, 409]` & 1 offer; 2 lịch → cả 2 `200`, chia đều cho 2 entry khác nhau |
| **QA-15** | **[CHARACTERIZATION — LR-01]** Bệnh nhân vừa huỷ lịch có entry `waiting` khớp đúng slot vừa huỷ | OQ-07 / LR-01 (chưa có spec) | 280.5 | **OBSERVED** *(không tính pass/fail spec)* | **OBS-01:** `selfOffers=1 (slotId=2, status=pending)`, `patient2Offers=0` |
| **QA-16** | **[LR-02]** Slot ở quá khứ (`current_date - 1 day`) bị huỷ không nên phát hành offer | Correctness / LR-02 | 290.9 | **FAIL** | **DEF-01**: Đăng ký waitlist quá khứ trả `201`, huỷ slot quá khứ tạo `1` pending offer |
| **QA-17** | **[LR-03]** Offer `pending` tồn đọng sau khi slot bị đặt trực tiếp và tác động phụ chặn entry sang slot khác | BR-07, AC-03.4, LR-03 | 446.6 | **PASS** *(theo thiết kế LR-03, ghi nhận tác động phụ)* | `PATIENT_2` giữ offer ảo (`slotStatus: "booked"`), bị bỏ qua khi slot 13 mở trống và chuyển cho `PATIENT_3` |
| **QA-18** | Thời gian phản hồi các API mới và huỷ lịch trên dữ liệu seed | NFR-06 (`< 500 ms`) | 313.2 | **PASS** | Đo thực tế từ `7.5 ms` đến `39.4 ms` |

---

## 4. Defect & Hành vi bất thường ghi nhận từ chạy thật

### DEF-01 (Từ QA-16 / LR-02) — Hệ thống cho phép đăng ký waitlist ngày quá khứ và mời bệnh nhân cho slot đã ở quá khứ
- **Mức độ sơ bộ:** Minor (Correctness).
- **Mô tả:** `POST /api/waitlist` chấp nhận ngày trong quá khứ (`2026-12-01` khi `current_date` là `2026-12-02`) và `offerNextForSlot` không kiểm tra thời gian slot còn ở tương lai, nên khi lịch hẹn trên slot quá khứ bị patient huỷ, hệ thống vẫn tạo lời mời `pending` cho slot đã qua.
- **Bước tái hiện:**
  1. Tạo slot ngày hôm qua (`current_date - 1 day`, `08:30-09:00`) qua `POST /api/slots` → `201`.
  2. `PATIENT_1` đặt lịch trên slot đó qua `POST /api/appointments` → `201`.
  3. `PATIENT_2` đăng ký waitlist cho ngày hôm qua qua `POST /api/waitlist` → `201`.
  4. `PATIENT_1` huỷ lịch qua `POST /api/appointments/:id/cancel` → `200`.
  5. `PATIENT_2` gọi `GET /api/my-offers`.
- **Expected:** Không phát hành lời mời cho slot đã qua (hoặc từ chối đăng ký waitlist/mời cho ngày quá khứ).
- **Actual:** `POST /api/waitlist` trả `201`; `GET /api/my-offers` của `PATIENT_2` trả về `1` offer `pending` cho slot ngày `2026-12-01` (`1 !== 0`).

### DEF-02 (Từ QA-11) — Tràn số nguyên INT32 (`> 2147483647`) ở `doctorId` / `offerId` gây lỗi HTTP `500` và lộ thông báo lỗi PostgreSQL thô
- **Mức độ sơ bộ:** Medium / Minor (Validation & Error Handling).
- **Mô tả:** Khi client truyền số nguyên dương hợp lệ cú pháp nhưng vượt giới hạn 32-bit signed integer của PostgreSQL (ví dụ `9999999999`), hàm kiểm tra ID vẫn cho đi qua tầng Repository xuống DB, gây lỗi SQL `22003` và trả về HTTP `500` kèm chuỗi lỗi nội bộ PostgreSQL.
- **Bước tái hiện:**
  1. Gửi `POST /api/waitlist` với `{"doctorId":9999999999,"date":"2026-12-02","fromTime":"09:00","toTime":"10:00"}` (role `patient`).
  2. Gửi `GET /api/waitlist?doctorId=9999999999` (role `staff`).
  3. Gửi `POST /api/offers/9999999999/respond` với `{"action":"accept"}` (role `patient`).
- **Expected:** Trả về lỗi client `400` (ID không hợp lệ) hoặc `404` (không tìm thấy tài nguyên), không trả `500`.
- **Actual:** Cả 3 API đều trả HTTP `500` với payload `{"error":"value \"9999999999\" is out of range for type integer"}` và in stack trace lỗi PG trên server console.

### OBS-01 (Từ QA-15 / LR-01 — Quan sát chưa có spec) — Bệnh nhân vừa huỷ lịch được mời lại chính slot mình vừa huỷ
- **Phân loại:** Observed Behavior (chưa có quy định trong `doc/specs/waitlist-feature.md`, không tính lỗi so với spec hiện hành).
- **Diễn biến thực nghiệm:** `PATIENT_1` đặt lịch ở slot 2 (`08:30-09:00`), đồng thời đăng ký waitlist khớp slot 2 trước `PATIENT_2`. Khi `PATIENT_1` tự huỷ lịch ở slot 2, `GET /api/my-offers` của `PATIENT_1` nhận ngay `1` offer `pending` cho chính `slotId = 2`, trong khi `PATIENT_2` nhận `0` offer.

### OBS-02 (Từ QA-17 / LR-03 — Hành vi theo thiết kế có tác động phụ) — Offer `pending` trên slot đã bị đặt trực tiếp chặn entry khỏi slot trống khác
- **Phân loại:** Known Consistency Trade-off (đã được Lead chấp nhận theo `BR-07` tại `LR-03`, ghi nhận tác động thực tế).
- **Diễn biến thực nghiệm:** Sau khi `PATIENT_4` đặt trực tiếp slot 2 (`POST /api/appointments`), lời mời của `PATIENT_2` vẫn giữ `pending` trong `GET /api/my-offers` (với `slotStatus: "booked"`) và `waitlist_entries` của `PATIENT_2` giữ `offered`. Khi một slot khác trong cùng khung giờ (`slotId = 13`, `09:00-09:30`) được huỷ, `PATIENT_2` bị bỏ qua và lời mời chuyển sang `PATIENT_3`. Sau khi `PATIENT_2` bấm `accept` (nhận `409`), offer mới chuyển `failed` và entry quay lại `waiting`.

---

## 5. Tổng hợp Acceptance Criteria đã xác minh

- **Đã xác minh đạt (Passed):**
  - `US-01`: `AC-01.1` (`QA-01`, `QA-03`), `AC-01.2` (`QA-10` — ngoại trừ biên tràn `INT32` ở `QA-11`), `AC-01.3` (`QA-10`), `AC-01.4` (`QA-09`).
  - `US-02`: `AC-02.1` (`QA-01`, `QA-02`), `AC-02.2` (`QA-04`, `QA-05`, `QA-06`), `AC-02.3` (`QA-02`), `AC-02.4` (`QA-12`), `AC-02.5` (`QA-08`).
  - `US-03`: `AC-03.1` (`QA-01`), `AC-03.2` (`QA-04`), `AC-03.3` (`QA-05`, `QA-06`), `AC-03.4` (`QA-07`, `QA-17`), `AC-03.5` (`QA-09`, `QA-10`), `AC-03.6` (`QA-08`).
  - `US-04`: `AC-04.1`, `AC-04.2`, `AC-04.3` (`QA-01`).
  - `NFR`: `NFR-01` (`QA-05`, `QA-13`, `QA-14`), `NFR-02` (`QA-13`, `QA-14`), `NFR-03` (`QA-05`, `QA-06`), `NFR-04` (`QA-03`, `QA-09`), `NFR-05` (`npm test` 67/67 pass), `NFR-06` (`QA-18`: 7.5–39.4 ms < 500 ms), `NFR-07` (`QA-06`).

---

## 6. Nội dung chưa kiểm thử

1. **Tiến trình `node server.js` chạy nền thực tế với `setInterval` sweep (`WAITLIST_SWEEP_INTERVAL_MS`):** Chưa khởi chạy tiến trình server riêng để quan sát timer tự động gọi `expireOverdueOffers()` theo chu kỳ thực; mới kiểm thử trực tiếp hàm `expireOverdueOffers()`.
2. **Đặt lịch trực tiếp `POST /api/appointments` song song với `accept` offer của cùng một bệnh nhân trên hai slot khác nhau trùng giờ:** Không kiểm thử như defect vì luồng `bookAppointment` cũ giữ nguyên hợp đồng không kiểm tra trùng giờ theo `development-handoff.md`.
3. **Giao diện người dùng (UI — `CT-02`), thông báo ngoài ứng dụng (`CT-03` / `OQ-03`), và các tính năng ngoài MVP (`OQ-01..06`):** Chưa có phần hiện thực để kiểm thử.
4. **Kiểm thử tải cao / nhiều người dùng đồng thời quy mô lớn:** Chỉ kiểm thử đồng thời cặp 2 request song song (`Promise.all`) và latency trên dữ liệu seed.
5. **Kiểm tra log runtime khi sweep nền gặp lỗi DB (`RV-05` / `NFR-08`):** Mới kiểm tra tĩnh mã nguồn (không có log PII) và kiểm tra response API (`QA-03`), chưa giả lập lỗi kết nối DB giữa batch sweep.


---

## Retest của lead

Sau khi sửa `DEF-02`: bộ QA 18 test, 17 pass, 1 fail (`QA-16`); `npm test` 67/67 pass; `npm run lint` pass.

