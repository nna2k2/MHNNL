# Test Analysis Report — Waitlist → Offer → Booking (WB3 Activity 2 · Bước 3)

Tài liệu phân tích kỹ thuật dựa trên kết quả chạy thật của bộ kiểm thử QA (`Day03/activity2-qa/tests/qa-waitlist-api.test.js`), bộ kiểm thử hồi quy (`npm test`), kiểm tra tĩnh (`npm run lint`) và đối chiếu trực tiếp mã nguồn trong `src/` và `server.js`.

---

## 1. Test Execution Summary (Tóm tắt kết quả kiểm thử)

- **Bộ QA Black-box / DB Integration (`Day03/activity2-qa/tests/qa-waitlist-api.test.js`):**
  - Tổng số kịch bản chạy qua `node --test`: **18** (`pass 16`, `fail 2`, `cancelled 0`, `skipped 0`, tổng thời gian `9071.7 ms`).
  - Trong đó:
    - **17 kịch bản kiểm chứng theo Spec / Correctness:** **15 PASS**, **2 FAIL** (`QA-11`, `QA-16`).
    - **1 kịch bản Characterization (`QA-15` — kiểm chứng `LR-01`):** Ghi nhận hành vi thực tế (**Observed Behavior**, không tính Pass/Fail theo spec).
- **Bộ hồi quy & test của Dev (`npm test`):**
  - Tổng số: **67 / 67 PASS**, **0 FAIL** (`47` test hồi quy API cũ trong `tests/regression-core.test.js` + `20` test tính năng mới trong `tests/waitlist.test.js`, tổng thời gian `15354.5 ms`).
- **Kiểm tra Lint (`npm run lint`):** **PASS** (exit code `0`).
- **Hiệu năng cục bộ (`QA-18` / `NFR-06`):** Toàn bộ 6 thao tác chính trên dữ liệu seed đạt `7.5 ms – 39.4 ms` (ngưỡng yêu cầu `< 500 ms`).

---

## 2. Defects Identified (Danh sách lỗi phát hiện)

Phân loại theo 4 mức độ chuẩn: **Critical / High / Medium / Low**.

### Critical
- *Không phát hiện defect mức Critical nào.* Toàn bộ luồng giao dịch chính (`cancel → offer → accept/decline/expire → confirm`), chống race condition đặt trùng slot/lịch trùng giờ, cô lập dữ liệu bệnh nhân và hồi quy 47 API cũ đều hoạt động ổn định.

### High
- *Không phát hiện defect mức High nào thuộc phạm vi bắt buộc của spec hiện hành.* (Lưu ý: hành vi `LR-01` về việc mời lại chính bệnh nhân vừa huỷ được xếp vào mục **Open Issues** do spec hiện tại chưa có quy định cấm hoặc cho phép).

### Medium
- **[DEF-02] Tràn số nguyên 32-bit (`INT32`) ở đầu vào `doctorId` / `offerId` gây lỗi HTTP `500` và lộ thông báo lỗi PostgreSQL thô** *(từ `QA-11`)*
  - **Mô tả:** Khi người dùng hoặc client gửi giá trị số nguyên dương hợp lệ cú pháp nhưng vượt ngưỡng tối đa kiểu `integer` trong PostgreSQL (`2,147,483,647`, ví dụ `9999999999`) tại `POST /api/waitlist`, `GET /api/waitlist?doctorId=...` hoặc `POST /api/offers/:id/respond`, hệ thống không chặn ở tầng validate mà truyền thẳng xuống truy vấn PostgreSQL, dẫn đến exception SQLSTATE `22003` và phản hồi HTTP `500` kèm nội dung lỗi database thô (`"value \"9999999999\" is out of range for type integer"`).
  - **Tác nhân kích hoạt:** Dữ liệu đầu vào bất thường hoặc kiểm thử biên ID lớn từ phía API consumer.

### Low
- **[DEF-01 / LR-02] Hệ thống chấp nhận đăng ký waitlist ngày quá khứ và phát hành offer cho slot đã ở quá khứ** *(từ `QA-16`)*
  - **Mô tả:** `POST /api/waitlist` trả về `201 Created` cho ngày trong quá khứ (`2026-12-01` khi `current_date = 2026-12-02`), và khi một lịch hẹn trên slot quá khứ bị bệnh nhân huỷ, hệ thống vẫn tạo `waitlist_offers(status='pending')` cho slot đó.
  - **Lý do xếp mức Low:** Dữ liệu seed hiện chỉ sinh slot từ `current_date` trở đi nên ít xảy ra nếu nhân viên không tạo slot quá khứ; tuy nhiên về mặt đúng đắn nghiệp vụ (Correctness) và tính nhất quán với `slotRepository` (chỉ hiển thị `s.date >= current_date`), người bệnh không thể đi khám một khung giờ đã trôi qua.

---

## 3. Impact Assessment (Đánh giá tác động lên BR / AC / NFR)

| Hạng mục | BR / AC / NFR bị ảnh hưởng | Mức độ tác động thực tế |
|---|---|---|
| **DEF-02** (HTTP `500` khi ID vượt `INT32`) | `AC-01.2`, `AC-01.3`, `AC-03.5`, hợp đồng API Spec §5 (chỉ định nghĩa mã lỗi `400`/`404`) | Khi gặp ID lớn (`> 2,147,483,647`), client nhận `500` thay vì `400`/`404`, gây sai hợp đồng API, tạo log error giả trên server và làm lộ thông báo lỗi nội bộ PostgreSQL (`pg_strtoint32_safe`). Không ảnh hưởng tới tính toàn vẹn dữ liệu DB (không ghi bậy). |
| **DEF-01 / LR-02** (Slot/ngày quá khứ) | Tính đúng đắn của `US-01`, `US-02` (`BR-02`), nhất quán với quy ước `s.date >= current_date` | Người dùng có thể nhận lời mời khám cho khung giờ đã qua nếu tồn tại slot quá khứ hoặc vừa quá giờ khám trong ngày hôm nay; `POST /api/waitlist` cũng chấp nhận đơn chờ vô nghĩa ở quá khứ. |
| **Quan sát LR-01** *(Open Issue)* | `US-02` (`BR-03`, `AC-02.1`), trải nghiệm công bằng điều phối | Nếu bệnh nhân tự huỷ lịch lại có entry `waiting` đăng ký sớm hơn người khác, hệ thống mời lại chính họ và đẩy ứng viên khác tiếp tục chờ; có thể bị lợi dụng hoặc gây vòng lặp huỷ-mời-huỷ nếu không chặn ở tầng nghiệp vụ. |
| **Quan sát LR-03** *(Trade-off thiết kế)* | `US-02`, `US-03` (`BR-07`, `AC-03.4`) | Khi slot bị đặt trực tiếp trước lúc bệnh nhân phản hồi, offer vẫn giữ `pending` trong `GET /api/my-offers` (kèm `slotStatus: "booked"`) và `waitlist_entries.status` bị giữ ở `'offered'`. Trong khoảng thời gian tối đa 30 phút đó, bệnh nhân này bị bỏ qua nếu có slot khác phù hợp vừa trống (đã chứng minh thực nghiệm ở `QA-17`). |

---

## 4. Possible Root Causes (Phân tích nguyên nhân gốc rễ theo code thật)

1. **Nguyên nhân gốc của `DEF-02` (Tràn `INT32` trả `500`):**
   - Trong `src/services/waitlistService.js`, hàm `parsePositiveInt(value)` (dòng `7–18`) gọi `toInt(str)` (`src/utils/validate.js` dòng `3–6`, dùng `Number.parseInt`) và chỉ kiểm tra `parsed && parsed > 0`, **không kiểm tra cận trên `<= 2147483647`** (giới hạn kiểu `integer`/`serial` 32-bit của PostgreSQL).
   - Các hàm `registerWaitlist` (dòng `70`, gọi `waitlistRepository.doctorExists` tại dòng `83`), `listWaitlistForStaff` (dòng `108`, gọi `listEntriesForStaff` tại dòng `119`) và `respondToOffer` (dòng `200`, gọi `findOfferMeta` tại dòng `205`) đều truyền thẳng số lớn đó làm tham số `$1` vào truy vấn SQL trên cột `integer` (`doctors.id`, `waitlist_offers.id`, `waitlist_entries.doctor_id`), khiến PostgreSQL ném lỗi `22003`.
   - Tại `server.js` (dòng `41–45`), middleware xử lý lỗi kiểm tra `const status = error.statusCode || 500;` và trả nguyên `error.message` ra JSON response nên thông điệp SQL gốc bị lộ về client khi `status === 500`.

2. **Nguyên nhân gốc của `DEF-01 / LR-02` (Đăng ký & mời slot quá khứ):**
   - Trong `src/services/waitlistService.js`, hàm `parseIsoDate(value, fieldName)` (dòng `25–42`) chỉ xác thực định dạng `YYYY-MM-DD` và tính hợp lệ lịch dương trên `Date.UTC`, không kiểm tra ngày đăng ký `>= current_date`.
   - Trong `offerNextForSlot(client, slotId)` (`src/services/waitlistService.js` dòng `133–186`), hàm lấy thông tin slot qua `waitlistRepository.findSlotForUpdate` (`src/repositories/waitlistRepository.js` dòng `116–130`) và chỉ kiểm tra `!slot || slot.status !== "available"` (dòng `140–142`), hoàn toàn bỏ qua điều kiện thời gian (`slot.date >= current_date` hoặc `slot.date + slot.startTime > now()`).

3. **Nguyên nhân gốc của `OBS-01 / LR-01` (Mời lại chính bệnh nhân vừa huỷ):**
   - Trong `src/services/appointmentService.js`, hàm `cancelAppointment` (dòng `55–85`) chuyển trạng thái lịch hẹn sang `'cancelled'` (dòng `70`) và trả slot về `'available'` (dòng `71`) trước khi gọi `waitlistService.offerNextForSlot(client, appointment.slot_id)` (dòng `73`), đồng thời không truyền `appointment.patient_id` vào `offerNextForSlot`.
   - Trong `src/repositories/waitlistRepository.js`, hàm `findNextCandidateForUpdate` (dòng `159–190`) chỉ loại trừ lịch hoạt động `a.status in ('booked', 'confirmed')` (dòng `180`) và không có điều kiện `we.patient_id <> $cancellingPatientId`, nên chính bệnh nhân vừa huỷ vẫn hợp lệ làm ứng viên FIFO.

4. **Nguyên nhân gốc của `OBS-02 / LR-03` (Offer tồn đọng chặn entry sang slot khác):**
   - Theo thiết kế BR-07, `appointmentService.bookAppointment` (`src/services/appointmentService.js` dòng `8–35`) không tác động tới bảng `waitlist_offers` và `waitlist_entries` khi slot được đặt trực tiếp.
   - Do đó `waitlistRepository.listActiveOffersByPatient` (`src/repositories/waitlistRepository.js` dòng `280–288`) vẫn trả về offer `pending` cho slot đã `booked` (chỉ lọc `wo.status = 'pending' and wo.expires_at > now()`), và `findNextCandidateForUpdate` (`waitlistRepository.js` dòng `167`) lọc `we.status = 'waiting'` nên bỏ qua entry đang mang trạng thái `'offered'` dù slot gắn với offer đó đã bị người khác đặt mất.

---

## 5. Regression Testing Recommendations (Khuyến nghị kiểm thử hồi quy)

1. **Chạy bắt buộc bộ hồi quy cốt lõi (`tests/regression-core.test.js`) và bộ feature (`tests/waitlist.test.js`) qua `npm test`** sau mọi chỉnh sửa sửa lỗi `DEF-01`/`DEF-02` hoặc điều chỉnh quy tắc `LR-01..LR-03`, bảo đảm `67/67` test tiếp tục pass và `npm run lint` đạt `0` lỗi.
2. **Bổ sung test hồi quy tự động cho các điểm sửa lỗi tương lai:**
   - Khi sửa `DEF-02`: kiểm thử lại biên `INT32` (`2147483647`, `2147483648`, `9999999999`) trên cả `POST /api/waitlist`, `GET /api/waitlist?doctorId=`, `POST /api/offers/:id/respond`, và kiểm tra đồng bộ với các API cũ nhận `:id` (`/api/appointments/:id/cancel`, `/api/appointments/:id/confirm`, `/api/slots/:id`).
   - Khi sửa `DEF-01 / LR-02`: kiểm thử cả slot ngày quá khứ (`current_date - 1 day`) lẫn slot trong ngày hôm nay nhưng `start_time` đã trôi qua so với `now()`.
   - Khi chốt quy tắc `LR-01` và `LR-03`: chạy lại kịch bản `QA-15` (cùng bệnh nhân huỷ và chờ slot) và `QA-17` (đặt trực tiếp slot rồi huỷ một slot khác cùng khung giờ) để xác nhận không gây lỗi hồi quy hoặc deadlock khi `bookAppointment` tương tác thêm với bảng waitlist.
3. **Kiểm thử hồi quy mức tiến trình khi tích hợp UI (`CT-02`):** Bổ sung test khởi động `node server.js` thực tế với `WAITLIST_SWEEP_INTERVAL_MS` ngắn để xác minh bộ đếm `setInterval` sweep hoạt động đúng và kiểm tra xử lý lỗi từng offer trong batch (`RV-05`).

---

## 6. Open Issues (Các vấn đề mở chưa chốt hoặc nằm ngoài scope)

1. **`LR-01` / `OQ-07` — Bệnh nhân tự huỷ có được mời lại chính slot vừa huỷ hay không:** Đã xác nhận thực nghiệm (`QA-15`) là hệ thống **đang mời lại** chính bệnh nhân vừa huỷ; cần Product Owner / Lead quyết định có cấm hành vi này ở vòng tiếp theo hay không.
2. **`LR-02` — Chặn đăng ký waitlist ngày quá khứ và chặn mời slot quá khứ/đã qua giờ khám:** Đã xác nhận (`QA-16`) là hệ thống chưa chặn; cần chốt thời điểm sửa (`CT-01` hotfix hay `CT-04`).
3. **`LR-03` — Tác động phụ giữ trạng thái `offered` khi slot đã bị đặt trực tiếp:** Nếu giữ nguyên thiết kế BR-07 (không huỷ offer khi `bookAppointment`), cần cân nhắc hiển thị rõ ở UI (`CT-02`) hoặc cập nhật `failed` chủ động trong `bookAppointment` để không làm ứng viên mất lượt ở slot khác cùng khung giờ.
4. **Hành vi `POST /api/appointments` (đặt trực tiếp) không kiểm tra trùng giờ (`BR-04`):** Nếu đặt trực tiếp chạy song song với `accept` offer của cùng bệnh nhân trên 2 slot trùng giờ, vẫn có nguy cơ tạo 2 lịch trùng vì chỉ nhánh `accept` khoá dòng `patients` và kiểm tra overlap.
5. **Tác vụ sweep nền (`server.js` + `RV-05`):** Chưa có kiểm thử end-to-end cho tiến trình `node server.js` chạy timer `setInterval`, và cơ chế fail-fast của `expireOverdueOffers()` có thể làm các offer quá hạn phía sau chờ sang chu kỳ kế tiếp nếu 1 offer trong batch lỗi DB bất ngờ.
6. **Các Open Questions gốc từ Spec (`OQ-01..OQ-06`):** Rút tên, chặn đăng ký trùng, ưu tiên ngoài FIFO, nhiều slot đồng thời, đổi trực tiếp lịch cũ, kênh thông báo ngoài app, kích hoạt khi bác sĩ/staff huỷ hoặc đổi lịch — tiếp tục chờ chốt scope cho `CT-02..CT-04`.


---

## Cập nhật của lead sau retest

- `DEF-02` (Medium) đã được sửa trong `parsePositiveInt` (`src/services/waitlistService.js`) và đóng sau retest: `QA-11` pass.
- Kết quả sau sửa: bộ QA 18 test, 17 pass, 1 fail (`QA-16`, `DEF-01/LR-02`); `npm test` 67/67 pass; `npm run lint` pass.
- Regression test cho lỗi này nằm trong `QA-11` (ID vượt INT32 trên `/api/waitlist` và `/api/offers/:id/respond`).
- `DEF-01/LR-02` còn mở vì spec chưa quy định ngày quá khứ; `LR-01` và `LR-03` còn chờ quyết định nghiệp vụ.

