# QA Assessment & Release Readiness — Waitlist → Offer → Booking (WB3 Activity 2 · Bước 4)

## 1. QA Summary (Tóm tắt kiểm thử QA)

Đội QA đã thực hiện kiểm thử độc lập từ ngoài vào (black-box HTTP API kết hợp kiểm chứng trạng thái trên PostgreSQL Docker thật cổng `55432`) cho slice backend **CT-01: Waitlist → Offer → Booking**, đối chiếu trực tiếp với đặc tả `doc/specs/waitlist-feature.md` và xác minh các điểm lưu ý `LR-01..LR-03` trong `Day03/activity1-development/review-report.md`:

- **Bộ test QA (`Day03/activity2-qa/tests/qa-waitlist-api.test.js`):** Thực thi `18` kịch bản (`tests 18`, `pass 16`, `fail 2`).
  - Trong `17` kịch bản đối chiếu theo Spec / Correctness: **`15 PASS`**, **`2 FAIL`** (`QA-11` — `DEF-02` tràn số nguyên `INT32` trả `500`; `QA-16` — `DEF-01 / LR-02` cho phép đăng ký & phát hành offer cho slot quá khứ).
  - Trong `1` kịch bản Characterization (`QA-15` — kiểm chứng thực nghiệm `LR-01`): **`Observed Behavior`** (xác nhận hệ thống đang mời lại chính bệnh nhân vừa huỷ lịch; không tính pass/fail theo spec vì spec chưa quy định).
- **Bộ hồi quy & test của Dev (`npm test`):** **`67 / 67 PASS`**, `0 FAIL` (gồm `47 / 47` test hồi quy các API nền trong `tests/regression-core.test.js` và `20 / 20` test của dev trong `tests/waitlist.test.js`).
- **Lint (`npm run lint`):** **`PASS`** (exit code `0`).

---

## 2. Test Coverage Summary (Tổng hợp độ phủ kiểm thử)

| Nhóm kiểm thử | Phạm vi đã phủ | Bằng chứng | Kết quả |
|---|---|---|---|
| **Đăng ký & xem Waitlist (`US-01`, Spec §5)** | Đăng ký `POST /api/waitlist`, `GET /api/my-waitlist`, `GET /api/waitlist` (lọc `doctorId`, `date`, kết hợp), validation thiếu trường/ngày/giờ/ID, bác sĩ `404`, tràn `INT32` | `QA-01`, `QA-02`, `QA-03`, `QA-10`, `QA-11` | 4 Pass, 1 Fail (`QA-11`) |
| **Kích hoạt lời mời FIFO (`US-02`)** | Patient huỷ kích hoạt 1 pending offer (TTL 30m), biên `from_time <= start_time < to_time`, đồng hạng `id ASC`, không ứng viên, staff huỷ không mời, bỏ qua lịch trùng (và liền kề không trùng), slot quá khứ, tự huỷ-tự chờ | `QA-01`, `QA-02`, `QA-08`, `QA-12`, `QA-15`, `QA-16` | 4 Pass, 1 Observed (`QA-15`), 1 Fail (`QA-16`) |
| **Phản hồi lời mời & Hết hạn (`US-03`)** | `accept` hợp lệ, `decline` mời kế tiếp & không mời lại cùng slot, quá hạn qua respond & sweep `expireOverdueOffers()`, `WAITLIST_OFFER_MINUTES`, slot bị đặt trước (`409`/`failed` + `LR-03`), lịch trùng lúc `accept`, RBAC & ownership & trạng thái lỗi | `QA-01`, `QA-04`, `QA-05`, `QA-06`, `QA-07`, `QA-08`, `QA-09`, `QA-10`, `QA-17` | 9 Pass |
| **Xác nhận lịch mới (`US-04`)** | Staff confirm lịch từ offer (`200` → `confirmed`), chặn patient confirm (`403`), chặn confirm lịch `cancelled` (`409`) | `QA-01` | 1 Pass |
| **Concurrency, Bảo mật & Hiệu năng (`NFR`)** | Race `accept` vs `book`, double `accept`, `accept` song song 2 offer trùng giờ, huỷ song song (cùng lịch & chia sẻ waitlist), `401`/`403`, không lộ PII, latency `< 500ms` | `QA-03`, `QA-09`, `QA-13`, `QA-14`, `QA-18` | 5 Pass |
| **Hồi quy nền MedBook (`NFR-05`)** | Auth, chuyên khoa, bác sĩ, quản lý slot, đặt/xác nhận/huỷ lịch cũ | `tests/regression-core.test.js` (`npm test`) | 47 / 47 Pass |
| **Ngoài phạm vi / Chưa phủ** | Timer `setInterval` trong tiến trình `node server.js` độc lập, tải lớn đa luồng, UI (`CT-02`), thông báo ngoài app (`CT-03`), `OQ-01..06` | — | Chưa kiểm thử |

---

## 3. Acceptance Criteria Verification (Xác minh từng tiêu chí chấp nhận)

| Tiêu chí | Mô tả ngắn | Trạng thái xác minh | Bằng chứng Test ID |
|---|---|---|---|
| **AC-01.1** | Patient đăng ký waitlist hợp lệ (`201`, `waiting`) và đọc danh sách của mình (`200`) | **Đã xác minh — Đạt** | `QA-01`, `QA-03` |
| **AC-01.2** | Thiếu field, sai định dạng ngày/giờ, ID sai, hoặc `fromTime >= toTime` → `400` | **Đã xác minh — Đạt có lưu ý** *(đạt cho case chuẩn; phát hiện `DEF-02` trả `500` khi `doctorId > 2147483647`)* | `QA-10` (Pass), `QA-11` (Fail — `DEF-02`) |
| **AC-01.3** | Đăng ký với bác sĩ không tồn tại → `404` | **Đã xác minh — Đạt có lưu ý** *(đạt với ID hợp lệ như `9999`; trả `500` nếu ID vượt `INT32`)* | `QA-10` (Pass), `QA-11` (Fail — `DEF-02`) |
| **AC-01.4** | Staff bị chặn `403` trên endpoint patient (và patient bị chặn `403` trên `GET /api/waitlist`) | **Đã xác minh — Đạt** | `QA-09` |
| **AC-02.1** | Patient huỷ tạo duy nhất 1 pending FIFO offer (30 phút), entry → `offered` | **Đã xác minh — Đạt** | `QA-01`, `QA-02` |
| **AC-02.2** | Từ chối hoặc hết hạn → mời ứng viên kế tiếp | **Đã xác minh — Đạt** | `QA-04`, `QA-05`, `QA-06` |
| **AC-02.3** | Không có ứng viên phù hợp → 0 lời mời | **Đã xác minh — Đạt** | `QA-02` |
| **AC-02.4** | Staff huỷ lịch → không tạo lời mời | **Đã xác minh — Đạt** | `QA-12` |
| **AC-02.5** | Bỏ qua ứng viên có lịch hoạt động trùng giờ, xét ứng viên kế tiếp | **Đã xác minh — Đạt** | `QA-08` |
| **AC-03.1** | `accept` hợp lệ → `200`, lịch `booked`/`in_person`, slot `booked`, offer `accepted`, entry `booked` | **Đã xác minh — Đạt** | `QA-01` |
| **AC-03.2** | `decline` → offer `declined`, entry về `waiting`, không mời lại cùng slot, mời người kế | **Đã xác minh — Đạt** | `QA-04` |
| **AC-03.3** | Quá hạn khi phản hồi → `409`, lưu `expired`, không tạo lịch, mời người kế | **Đã xác minh — Đạt** | `QA-05`, `QA-06` |
| **AC-03.4** | Slot đã bị đặt trước khi `accept` → `409`, không tạo lịch thứ 2, offer `failed` | **Đã xác minh — Đạt** | `QA-07`, `QA-17` |
| **AC-03.5** | Offer người khác `403`, không còn `pending` `409`, không tồn tại `404`, `action` sai `400` | **Đã xác minh — Đạt có lưu ý** *(trả `500` nếu `:id > 2147483647` theo `DEF-02`)* | `QA-09`, `QA-10` (Pass), `QA-11` (Fail) |
| **AC-03.6** | Patient có lịch hoạt động trùng giờ khi `accept` → `409`, offer `failed`, không tạo lịch | **Đã xác minh — Đạt** | `QA-08` |
| **AC-04.1** | Staff confirm lịch `booked` từ offer → `confirmed` | **Đã xác minh — Đạt** | `QA-01` |
| **AC-04.2** | Patient tự confirm → `403` | **Đã xác minh — Đạt** | `QA-01` |
| **AC-04.3** | Confirm lịch đã `cancelled` → `409` | **Đã xác minh — Đạt** | `QA-01` |
| **NFR-01..07** | Transaction, concurrency lock, đồng hồ DB, không lộ PII, hồi quy pass, `< 500ms`, `WAITLIST_OFFER_MINUTES` | **Đã xác minh — Đạt** | `QA-03`, `QA-05`, `QA-06`, `QA-09`, `QA-13`, `QA-14`, `QA-18`, `npm test` |
| **NFR-08** | Không ghi PII bệnh nhân vào log | **Xác minh một phần** *(đã kiểm tra tĩnh code & response `QA-03`; chưa giả lập lỗi runtime trong sweep)* | Static check, `QA-03` |

---

## 4. Remaining Risks (Rủi ro còn lại)

1. **Rủi ro từ defect đã phát hiện (`DEF-02` — Medium & `DEF-01/LR-02` — Low):**
   - `DEF-02`: Bất kỳ client nào gửi ID số nguyên lớn hơn `2,147,483,647` sẽ nhận HTTP `500` kèm thông điệp lỗi PostgreSQL thô.
   - `DEF-01 / LR-02`: Nếu có slot ngày quá khứ (hoặc slot trong ngày đã qua giờ khám), hệ thống vẫn phát hành offer vô nghĩa cho bệnh nhân.
2. **Rủi ro nghiệp vụ chưa chốt rule (`LR-01 / OBS-01`):** Bệnh nhân tự huỷ lịch có thể được mời lại chính slot vừa huỷ và chiếm lượt của người chờ sau (`QA-15`), có thể gây bất công hoặc vòng lặp huỷ-mời nếu người dùng thao tác nhầm/lạm dụng.
3. **Rủi ro trải nghiệm do offer tồn đọng (`LR-03 / OBS-02`):** Sau khi slot bị đặt trực tiếp, lời mời `pending` vẫn hiển thị trong `GET /api/my-offers` (`slotStatus: "booked"`) và entry ở trạng thái `'offered'` bị bỏ qua nếu có slot khác trống trong cùng khung giờ (`QA-17`).
4. **Rủi ro chưa kiểm thử tiến trình sweep nền thực tế & trùng giờ trên API đặt thường cũ:**
   - Timer `setInterval` trong `server.js` chưa được kiểm thử dưới dạng tiến trình `node server.js` chạy độc lập.
   - Luồng đặt lịch thường cũ (`POST /api/appointments`) không kiểm tra trùng giờ như `BR-04`, nên nếu chạy song song với `accept` offer của cùng bệnh nhân trên 2 slot trùng giờ vẫn có thể phát sinh 2 lịch trùng.

---

## 5. Recommendations (Khuyến nghị hành động)

1. **Trước khi triển khai sản phẩm / demo rộng rãi:**
   - **Sửa `DEF-02` (Ưu tiên Medium):** Bổ sung kiểm tra giới hạn `parsed <= 2147483647` trong `parsePositiveInt` của `src/services/waitlistService.js` (và cân nhắc chặn lộ thông điệp lỗi SQL khi `status === 500` trong `server.js`).
   - **Chốt và xử lý `LR-01` & `DEF-01/LR-02`:** Product Owner / Lead chốt rule loại trừ `we.patient_id` của chính người vừa huỷ (hoặc cho phép có chủ đích) và bổ sung điều kiện `date >= current_date` / slot còn ở tương lai cho `registerWaitlist` và `offerNextForSlot`.
2. **Khi triển khai `CT-02` (UI):**
   - Hiển thị cảnh báo hoặc tự làm mới offer nếu `slotStatus !== "available"` (giảm tác động của `LR-03`), hoặc xem xét huỷ/đánh dấu `failed` offer `pending` ngay khi `bookAppointment` đặt mất slot.
3. **Bổ sung kiểm thử:**
   - Thêm smoke test khởi động `node server.js` với `WAITLIST_SWEEP_INTERVAL_MS` ngắn để xác nhận bộ đếm nền end-to-end hoạt động đúng.

---

## 6. QA Assessment (Đánh giá mức độ sẵn sàng)

**Kết luận đề xuất của QA:** **`Ready with Known Risks`**

**Căn cứ thực nghiệm:**
1. Toàn bộ `18/18` Acceptance Criteria chức năng (AC-01 có 4, AC-02 có 5, AC-03 có 6, AC-04 có 3; báo cáo QA ban đầu ghi nhầm 16) (`AC-01.1..AC-04.3`), `8/8` Business Rules (`BR-01..BR-08`), kịch bản concurrency (`QA-13`, `QA-14`), cơ chế hết hạn & sweep (`QA-05`, `QA-06`), bảo mật phân quyền/PII (`QA-03`, `QA-09`) và hiệu năng cục bộ (`QA-18`: `7.5–39.4 ms < 500 ms`) đều **đạt**.
2. Bộ hồi quy cốt lõi (`47/47`) và bộ test của dev (`20/20`) qua `npm test` đạt **`67/67 PASS`**, `npm run lint` đạt **`0` lỗi** — không làm vỡ bất kỳ tính năng hiện hữu nào.
3. Không có lỗi **Critical** hay **High**. Hai lỗi thất bại trên bộ QA đều ở mức **Medium** (`DEF-02`: tràn `INT32` trả `500`) và **Low** (`DEF-01/LR-02`: slot quá khứ), không ảnh hưởng tới luồng nghiệp vụ chuẩn trên dữ liệu hợp lệ; các rủi ro `LR-01`, `LR-03` và phần chưa kiểm thử (`setInterval` process thực tế, UI `CT-02`) đã được khoanh vùng và có phương án xử lý rõ ràng để đội tiếp theo tiếp nhận có kiểm soát.

## 7. Retest sau sửa DEF-02 và Quyết định của Human (lead)

- Lead chạy lại độc lập bộ QA trước khi sửa: 18 test, 16 pass, 2 fail (`QA-11`, `QA-16`), khớp báo cáo QA.
- Lead sửa `DEF-02` bằng cách chặn `id > 2147483647` trong `parsePositiveInt` (`src/services/waitlistService.js`). Retest: `npm test` = **67/67 pass**; bộ QA = **18 test, 17 pass, 1 fail** (`QA-16`); `npm run lint` pass. `DEF-02` đã đóng.
- `DEF-01/LR-02` còn mở (Low). Spec chưa quy định ngày quá khứ nên chưa tự thêm quy tắc. `LR-01` và `LR-03` là hành vi chưa có spec/theo thiết kế, giữ nguyên.
- **Quyết định của Human (lead): `Ready with Known Risks`.** Có thể chuyển sang giai đoạn tiếp theo trong phạm vi workshop. Chưa phù hợp để triển khai thật cho đến khi chốt `LR-01`, `DEF-01/LR-02`, `LR-03` và kiểm tra tiến trình nền `node server.js`.
