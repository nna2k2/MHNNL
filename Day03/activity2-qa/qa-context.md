# QA Context — Dynamic Appointment Rescheduling & Waiting List (WB3 Activity 2 · Bước 1)

**Tài liệu đặc tả tham chiếu:** `doc/specs/waitlist-feature.md` (hiệu lực cao nhất), `doc/prod.md`, `doc/data-model.md`, `doc/backend-flows.md`.  
**Gói bàn giao phát triển tham chiếu:** `Day03/activity1-development/` (`task-plan.md`, `development-context.md`, `coding-log.md`, `unit-test-report.md`, `review-report.md`, `api-specification.md`, `development-handoff.md`).

---

## 1. Feature Summary (Tóm tắt tính năng)

Tính năng **Waitlist → Offer → Booking** (task **CT-01**, phương án kiến trúc A — module nội bộ và tác vụ nền trong cùng Express/PostgreSQL) bổ sung cơ chế danh sách chờ và mời tự động khi có lịch hẹn bị huỷ bởi bệnh nhân:

1. **Đăng ký & theo dõi danh sách chờ (Waitlist):** Bệnh nhân đăng ký chờ khám theo bác sĩ, ngày khám và khung giờ mong muốn (`fromTime < toTime`), xem danh sách chờ của riêng mình; nhân viên (`staff`) xem danh sách chờ và lọc theo bác sĩ/ngày.
2. **Kích hoạt lời mời tự động (FIFO Offer Trigger):** Trong cùng PostgreSQL transaction khi **chủ lịch (patient)** huỷ một lịch hẹn, hệ thống trả slot về `available` và tìm ứng viên `waiting` phù hợp đầu tiên theo thứ tự đăng ký (`created_at ASC, id ASC`), không có lịch hoạt động trùng giờ, chưa từng nhận offer cho slot đó, để phát tối đa 01 lời mời `pending` với thời hạn phản hồi mặc định 30 phút (`WAITLIST_OFFER_MINUTES`). Không giữ slot khi phát lời mời (slot vẫn `available`).
3. **Xem & phản hồi lời mời (Offer Response & Expiry):** Bệnh nhân xem các lời mời `pending` còn hạn qua API trong ứng dụng (`GET /api/my-offers`), sau đó chọn `accept` (tạo lịch hẹn `booked`/`in_person` và khoá slot `booked` trong một transaction, để staff xác nhận theo luồng hiện có) hoặc `decline` (trả entry về `waiting`, không mời lại cùng slot và tự động mời người kế tiếp). Lời mời quá hạn bị từ chối với HTTP `409`, cập nhật `expired` và chuyển mời người kế tiếp; hệ thống cũng có tác vụ sweep định kỳ xử lý lời mời quá hạn.

---

## 2. QA Scope (Phạm vi kiểm thử)

### Trong phạm vi kiểm thử (In Scope)
- **API & Business Logic của CT-01:**
  - `POST /api/waitlist` (đăng ký waitlist, validate đầu vào, RBAC, kiểm tra bác sĩ tồn tại).
  - `GET /api/my-waitlist` (xem danh sách chờ của bản thân, cách ly dữ liệu theo bệnh nhân).
  - `GET /api/waitlist` (nhân viên xem toàn bộ / lọc `?doctorId`, `?date`, validate tham số, RBAC).
  - `GET /api/my-offers` (chỉ trả offer `pending` còn hạn của bản thân, không lộ PII người khác).
  - `POST /api/offers/:id/respond` (`accept` / `decline`, xử lý quá hạn, slot bị đặt trước, lịch trùng giờ, quyền sở hữu, trạng thái không hợp lệ).
  - Tác dụng phụ trên `POST /api/appointments/:id/cancel` (chỉ kích hoạt khi `patient` chủ lịch huỷ; `staff` huỷ không kích hoạt).
  - Tác vụ xử lý hết hạn `expireOverdueOffers()` và cấu hình `WAITLIST_OFFER_MINUTES`.
- **Tích hợp với luồng đặt/xác nhận lịch hiện có:**
  - Luồng staff xác nhận lịch được tạo từ waitlist (`POST /api/appointments/:id/confirm`), chặn patient confirm (`403`), chặn confirm lịch đã huỷ (`409`).
  - Tranh chấp slot giữa `accept` offer và đặt lịch trực tiếp `POST /api/appointments`.
  - Hồi quy toàn bộ API nền của MedBook qua `tests/regression-core.test.js` (`npm test`).
- **Phi chức năng mức backend:** Toàn vẹn giao dịch DB, khoá đồng thời (`FOR UPDATE` / unique index), đồng hồ DB khi kiểm tra hạn, bảo vệ quyền riêng tư response, thời gian phản hồi trên dữ liệu seed.
- **Kiểm chứng thực nghiệm các quan sát từ Lead Review:** `LR-01`, `LR-02`, `LR-03`.

### Ngoài phạm vi kiểm thử / Không tính là lỗi (Out of Scope Exceptions)
- Giao diện người dùng (UI — `CT-02`, chưa hiện thực trong MVP).
- Kênh thông báo ngoài ứng dụng như SMS/Email/Push, retry/escalation và thông báo bác sĩ (`CT-03`, `OQ-03`).
- Rút tên khỏi danh sách chờ và chặn đăng ký trùng lặp (`OQ-01`).
- Chế độ ưu tiên ngoài FIFO, nhiều slot cùng lúc cho một lời mời, tự động huỷ lịch cũ khi đổi slot (`OQ-02`).
- Kích hoạt waitlist khi bác sĩ/bệnh viện đổi lịch hoặc khi `staff` huỷ lịch (`BR-01`, `OQ-06`).
- Quyền xem mở rộng / chính sách lưu giữ dữ liệu dài hạn (`OQ-04`) và chỉ số KPI/baseline (`OQ-05`).
- Hạn chế cố hữu đã chấp nhận của luồng đặt trực tiếp cũ `POST /api/appointments` không kiểm tra trùng giờ giữa 2 slot khác nhau (đã ghi nhận tại `development-handoff.md`).

---

## 3. Components Under Test (Thành phần chịu kiểm thử)

| Thành phần | File | Vai trò cần xác minh |
|---|---|---|
| **Database Schema & Seed** | `src/db/migrate.js`, `src/db/seed.js` | Bảng `waitlist_entries`, `waitlist_offers`, ràng buộc `CHECK`, `unique(entry_id, slot_id)`, partial unique index `one_pending_offer_per_slot`, tính idempotent và `resetData()`. |
| **Waitlist Routes** | `src/routes/waitlist.routes.js` | Ánh xạ đúng 5 endpoint `/api/...`, gắn `demoAuth` và `requireRole`, chuyển lỗi đồng nhất về error handler. |
| **Waitlist Service** | `src/services/waitlistService.js` | Validation đầu vào, quy tắc FIFO, lọc trùng giờ, quản lý transaction và thứ tự khoá, xử lý rollback/commit cho nhánh `409` (`expired`/`failed`), `expireOverdueOffers()`. |
| **Waitlist Repository** | `src/repositories/waitlistRepository.js` | Truy vấn SQL thuần, chọn ứng viên `FOR UPDATE OF we SKIP LOCKED`, tính overlap `[start, end)`, kiểm tra hạn theo `now()` DB, ánh xạ `camelCase`, không lộ PII ở truy vấn của patient. |
| **Appointment Service (Hook)** | `src/services/appointmentService.js` | Mở rộng `cancelAppointment` gọi `offerNextForSlot` trong cùng transaction chỉ khi `user.role === "patient"`, giữ nguyên hợp đồng cũ. |
| **Server & Sweep Config** | `server.js` | Mount `waitlistRoutes`, format JSON lỗi `{ error }` / thành công `{ data }`, khởi chạy `setInterval` sweep khi chạy trực tiếp. |
| **Core Regression Surface** | `src/routes/{auth,doctors,appointments}.routes.js`, `src/services/{auth,slot,appointment}Service.js` | Không bị phá vỡ hợp đồng bởi các thay đổi của CT-01. |

---

## 4. Critical Business Rules (Quy tắc nghiệp vụ trọng yếu)

1. **Quy tắc nền (`doc/prod.md`):** Một slot có tối đa 01 lịch hẹn hoạt động (`booked`/`confirmed`); chỉ đặt được slot `available`; chỉ `staff` xác nhận `booked → confirmed`; `cancelled` là trạng thái cuối.
2. **BR-01 (Điều kiện kích hoạt):** Chỉ kích hoạt tìm & mời ứng viên waitlist khi chính **patient** (chủ lịch) huỷ lịch; `staff` huỷ không tạo lời mời.
3. **BR-02 (Khớp điều kiện ứng viên):** Ứng viên phải cùng `doctor_id`, cùng `date`, và `from_time <= slot.start_time < to_time` (biên trên loại trừ dấu bằng).
4. **BR-03 (Thứ tự FIFO):** Xét các entry `waiting` theo `created_at ASC`, đồng hạng lấy `id ASC`.
5. **BR-04 (Không trùng giờ):** Bỏ qua ứng viên đang có lịch hẹn hoạt động (`booked`/`confirmed`) giao nhau về thời gian trên cùng ngày.
6. **BR-05 (Tối đa 1 pending offer/slot):** Tại một thời điểm mỗi slot có tối đa 01 lời mời `pending`; mời tuần tự từng người.
7. **BR-06 (Thời hạn phản hồi):** Hạn mặc định 30 phút (cấu hình qua `WAITLIST_OFFER_MINUTES`), kiểm tra bằng đồng hồ DB/server; phản hồi sau hạn phải bị từ chối `409`.
8. **BR-07 (Không giữ slot):** Phát lời mời không đổi trạng thái slot (`available`). Slot vẫn có thể bị đặt trực tiếp; khi `accept` phải kiểm tra lại slot và lịch trùng trong transaction (`409` nếu xung đột).
9. **BR-08 (Kết quả accept / decline / expire):** `accept` hợp lệ tạo `appointments(status='booked', type='in_person')` và cập nhật `slots.status='booked'`, `waitlist_offers.status='accepted'`, `waitlist_entries.status='booked'` nguyên tử; `decline` hoặc `expired` chuyển tiếp sang ứng viên kế tiếp nếu còn và không mời lại chính entry đó cho cùng slot.

---

## 5. Acceptance Criteria to Verify (Tiêu chí chấp nhận cần xác minh)

- **US-01 (Đăng ký & xem waitlist):**
  - `AC-01.1`: Patient đăng ký thành công nhận `201`, trạng thái `waiting`; đọc được danh sách của mình (và xem được theo role staff).
  - `AC-01.2`: Thiếu `doctorId`/`date`/`fromTime`/`toTime`, sai định dạng, hoặc `fromTime >= toTime` trả `400`.
  - `AC-01.3`: `doctorId` không tồn tại trả `404`.
  - `AC-01.4`: `staff` bị chặn `403` trên endpoint của `patient`; `patient` bị chặn `403` trên `GET /api/waitlist`.
- **US-02 (Kích hoạt mời khi huỷ lịch):**
  - `AC-02.1`: Khi có từ 2 ứng viên hợp lệ trở lên và patient huỷ lịch, chỉ ứng viên đăng ký sớm hơn nhận 01 offer `pending`, `expires_at = offered_at + 30 phút`, entry chuyển `offered`.
  - `AC-02.2`: Khi người nhận từ chối hoặc hết hạn, hệ thống mời ứng viên phù hợp kế tiếp.
  - `AC-02.3`: Không có ứng viên phù hợp thì không tạo offer.
  - `AC-02.4`: Staff huỷ lịch thì không tạo offer.
  - `AC-02.5`: Ứng viên có lịch hoạt động trùng giờ bị bỏ qua, xét tiếp ứng viên sau.
- **US-03 (Phản hồi lời mời):**
  - `AC-03.1`: `accept` hợp lệ trả `200`, tạo lịch `booked` (`in_person`), slot `booked`, offer `accepted`, entry `booked`.
  - `AC-03.2`: `decline` hợp lệ trả `200`, offer `declined`, không tạo lịch, entry về `waiting` (không mời lại cùng slot) và mời người kế tiếp.
  - `AC-03.3`: Phản hồi sau hạn trả `409`, offer lưu trạng thái `expired`, không tạo lịch và mời người kế tiếp.
  - `AC-03.4`: `accept` khi slot đã bị đặt trả `409`, không tạo lịch thứ hai, offer thành `failed`.
  - `AC-03.5`: Offer của người khác → `403`; không còn `pending` → `409`; không tồn tại → `404`; `action` không hợp lệ / thiếu → `400`.
  - `AC-03.6`: `accept` khi bệnh nhân đã có lịch hoạt động trùng giờ → `409`, không tạo lịch, offer thành `failed`.
- **US-04 (Xác nhận lịch mới):**
  - `AC-04.1`: Staff xác nhận lịch `booked` tạo từ offer chuyển sang `confirmed` (`200`).
  - `AC-04.2`: Patient tự xác nhận bị từ chối `403`.
  - `AC-04.3`: Xác nhận lịch đã `cancelled` bị từ chối `409`.
- **Phi chức năng (NFR-01..NFR-08) & Hợp đồng API:** Transaction rollback toàn vẹn, chống race condition, kiểm tra hạn bằng đồng hồ DB, không lộ PII bệnh nhân khác, tương thích ngược test hồi quy, thời gian phản hồi thông thường `< 500ms` trên dữ liệu seed, cấu hình `WAITLIST_OFFER_MINUTES`, không log PII.

---

## 6. High-Risk Areas (Vùng rủi ro cao)

1. **Hành vi chưa được spec quy định khi bệnh nhân tự huỷ và tự nhận lại offer (`LR-01` — Major):** Một bệnh nhân đang giữ lịch tại slot X đồng thời có entry `waiting` khớp đúng slot X. Khi bệnh nhân huỷ lịch, lịch đã chuyển `cancelled` nên không bị coi là trùng giờ; hệ thống có thể chọn chính bệnh nhân vừa huỷ làm ứng viên nhận lời mời (thậm chí ưu tiên trước người chờ khác nếu đăng ký sớm hơn). Cần kiểm chứng thực nghiệm và ghi nhận hành vi quan sát được.
2. **Slot ở quá khứ vẫn có thể kích hoạt lời mời (`LR-02` — Minor):** Hàm `offerNextForSlot` và API `POST /api/waitlist` chưa chặn ngày/giờ quá khứ (`date < current_date` hoặc giờ đã qua). Nếu tồn tại slot quá khứ bị huỷ, hệ thống có thể phát hành lời mời cho slot không còn giá trị khám thực tế.
3. **Offer `pending` tồn đọng sau khi slot bị đặt trực tiếp (`LR-03` — Minor/Consistency):** Do BR-07 không giữ slot, sau khi slot bị đặt qua `POST /api/appointments`, lời mời `pending` vẫn hiển thị trong `GET /api/my-offers` (với `slotStatus: "booked"`) cho tới khi bệnh nhân phản hồi (`failed`) hoặc hết hạn; đồng thời trạng thái `offered` của entry có nguy cơ làm ứng viên bỏ lỡ slot khác mới trống trong cùng khung giờ chờ cho tới khi offer cũ được giải phóng.
4. **Tranh chấp đồng thời (Concurrency & Deadlock):**
   - `accept` offer song song với `POST /api/appointments` trên cùng một slot.
   - Cùng bệnh nhân `accept` song song hai lời mời khác bác sĩ nhưng trùng khung giờ.
   - Hai lệnh huỷ lịch chạy song song trên cùng một appointment hoặc trên hai appointment khác nhau cùng khớp một ứng viên waitlist (`SKIP LOCKED`).
   - Đặt lịch trực tiếp `POST /api/appointments` song song với `accept` offer của cùng một bệnh nhân (do `bookAppointment` cũ không kiểm tra trùng giờ).
5. **Quá hạn, commit khi trả lỗi `409` và tác vụ sweep nền:** Nhánh `respondToOffer` khi `expired` hoặc `failed` phải commit thay đổi trạng thái DB trước khi ném `409` (tránh rollback làm mất trạng thái `expired`/`failed`); `expireOverdueOffers()` phải idempotent và xử lý đúng cấu hình `WAITLIST_OFFER_MINUTES`; rủi ro `RV-05` (một offer lỗi trong batch sweep làm dừng các offer còn lại) và chưa test tiến trình `node server.js` chạy timer thực.
6. **Validation biên và kiểu dữ liệu ID/Date/Time:** Giá trị ID không phải số, số âm, `0`, hoặc vượt ngưỡng `INT32` của PostgreSQL; định dạng ngày không hợp lệ (`2026-02-29`, `2026-02-30`); biên khoảng giờ `from_time <= start_time < to_time` và giao nhau `[start, end)` cho các slot liền kề nhau.

---

## 7. Recommended Testing Strategy (Chiến lược kiểm thử đề xuất)

| Loại kiểm thử | Vai trò | Phạm vi áp dụng & Lý do |
|---|---|---|
| **API Testing (Chính — Black-box HTTP)** | Trọng tâm chính | Kiểm thử toàn bộ hành vi từ ngoài vào qua HTTP (`app.listen(0)`, header `X-Demo-User-Id`) đối chiếu trực tiếp `doc/specs/waitlist-feature.md`: hợp đồng JSON, mã trạng thái `200/201/400/401/403/404/409`, luồng E2E `cancel → offer → respond → confirm`, phân quyền, validation, bảo mật dữ liệu response, độ trễ `< 500ms`. |
| **Integration Testing trên PostgreSQL thật** | Trọng tâm bổ trợ bắt buộc | Không dùng mock DB. Chạy trực tiếp trên PostgreSQL Docker (`55432`) với `migrateAndSeed({ reset: true })` để kiểm chứng transaction atomicity, rollback/commit ở nhánh `409`, ép `expires_at` theo đồng hồ DB cho test hết hạn và `expireOverdueOffers()`, kiểm chứng race condition qua `Promise.all` và trạng thái bảng `waitlist_entries`/`waitlist_offers`/`slots`/`appointments`, cũng như tái hiện `LR-01..LR-03`. |
| **Regression Testing** | Rào bảo vệ | Chạy nguyên trạng `tests/regression-core.test.js` qua `npm test` để bảo đảm 47 kịch bản cốt lõi (auth, bác sĩ, slot, đặt/xác nhận/huỷ lịch) không bị ảnh hưởng. |
| **End-to-End UI Testing** | **Không áp dụng** | **Lý do:** Phạm vi CT-01 chỉ xây dựng tầng backend API và DB (`doc/specs/waitlist-feature.md` §1, `task-plan.md`); phần giao diện waitlist/offers (`CT-02`) chưa được triển khai nên chưa có thành phần UI để kiểm thử E2E trên trình duyệt. |

---

## 8. Open Questions (Câu hỏi mở cần stakeholder / lead làm rõ)

1. **OQ-07 / LR-01 (Ưu tiên cao):** Khi bệnh nhân tự huỷ lịch hẹn nhưng đồng thời có entry `waiting` khớp chính slot đó, hệ thống **có được phép mời lại chính bệnh nhân vừa huỷ** không, hay phải loại trừ `we.patient_id = cancelling_patient_id` (ít nhất cho lượt huỷ đó)?
2. **LR-02:** Có cần bổ sung rule từ chối đăng ký waitlist cho ngày trong quá khứ (`date < current_date`) và chặn `offerNextForSlot` đối với slot đã qua thời gian khám (`date < current_date` hoặc đã qua giờ bắt đầu) không?
3. **LR-03:** Khi slot đã bị đặt trực tiếp (`POST /api/appointments`), có nên chủ động đánh dấu `failed` (và trả entry về `waiting`) cho offer `pending` của slot đó ngay trong transaction đặt lịch để bệnh nhân không thấy lời mời "ảo" trong `GET /api/my-offers` và không bị kẹt trạng thái `offered` khi có slot khác mở ra không?
4. **Hành vi cũ `POST /api/appointments` khi đặt trùng giờ:** Có kế hoạch áp dụng kiểm tra trùng giờ cho cả luồng đặt thường (`bookAppointment`) để đồng nhất với `BR-04` hay giữ nguyên hành vi cũ?
5. **Các Open Questions gốc của Spec (`OQ-01..OQ-06`):** Rút tên & chặn đăng ký trùng (`OQ-01`), ngưỡng ưu tiên ngoài FIFO / đổi trực tiếp lịch cũ (`OQ-02`), kênh gửi ngoài app & retry/escalation (`OQ-03`), phân quyền chi tiết & lưu giữ của staff (`OQ-04`), KPI (`OQ-05`), kích hoạt khi bác sĩ/bệnh viện đổi lịch (`OQ-06`) — khi nào đưa vào các iteration tiếp theo (`CT-02..CT-04`).
