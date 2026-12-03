# Code Review Report — CT-01: Waitlist → Offer → Booking (WB3 Activity 1 · Bước 4)

Phạm vi review độc lập: `src/db/migrate.js`, `src/repositories/waitlistRepository.js`, `src/services/waitlistService.js`, `src/routes/waitlist.routes.js`, `src/services/appointmentService.js`, `server.js`, `tests/waitlist.test.js`.
Trục đánh giá: Correctness, BR Compliance, Reliability/Error Handling, Security (ownership & data exposure), Maintainability, Test Quality.

---

## 1. Danh sách Phát hiện (Findings)

### [RV-01] Major — Security / Lock Contention: `respondToOffer` khoá dòng slot trước khi kiểm tra quyền sở hữu
- **Vị trí:** `src/services/waitlistService.js` (`respondToOffer`), `src/repositories/waitlistRepository.js` (`findOfferSlotId`).
- **Mô tả:** Ban đầu `findOfferSlotId(offerId)` chỉ lấy `slot_id`. Khi một patient gọi `POST /api/offers/:id/respond` vào `offerId` của bệnh nhân khác (hoặc offer đã kết thúc), service vẫn mở transaction và chạy `findSlotForUpdate` khoá dòng slot của người khác trước khi phát hiện `403`/`409`.
- **Tác động:** Bệnh nhân khác có thể gây tranh chấp khoá (`FOR UPDATE`) trên slot không thuộc về mình và tốn connection DB không cần thiết.
- **Đề xuất:** Thay `findOfferSlotId` bằng `findOfferMeta` trả `{ slotId, status, patientId }`, kiểm tra sớm `403` / `409` trước khi mở transaction, đồng thời giữ nguyên kiểm tra lại sau `FOR UPDATE` bên trong transaction để bảo toàn tính nhất quán khi đồng thời.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Chấp nhận — Đã sửa ngay.**

---

### [RV-02] Major — Test Quality: Test sweep `expireOverdueOffers` bị flaky theo tải máy
- **Vị trí:** `tests/waitlist.test.js` (test #20 `Sweep expireOverdueOffers...`).
- **Mô tả:** Phiên bản đầu đặt `WAITLIST_OFFER_MINUTES = "0.001"` (~60ms) rồi gọi `GET /api/my-offers` trước khi ngủ 150ms. Khi máy chạy test chậm (~317ms cho test case), offer đã kịp hết hạn trước bước `GET /api/my-offers`, khiến test fail ngắt quãng (`0 !== 1`).
- **Tác động:** Bộ test thiếu ổn định (flaky), dễ báo fail giả khi chạy song song hoặc trên CI tải cao.
- **Đề xuất:** Tách rõ kiểm chứng `WAITLIST_OFFER_MINUTES` bằng giá trị `"15"` (đo `expiresAt - offeredAt === 15m` tất định), và ép quá hạn bằng `UPDATE waitlist_offers SET expires_at = now() - interval '1 minute'` trước khi gọi `expireOverdueOffers()`.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Chấp nhận — Đã sửa ngay.**

---

### [RV-03] Minor — Reliability: Thiếu cờ chống chồng chéo nhịp sweep trong `server.js`
- **Vị trí:** `server.js` (`start()` → `setInterval`).
- **Mô tả:** Nếu `WAITLIST_SWEEP_INTERVAL_MS` được cấu hình ngắn hoặc DB phản hồi chậm, các tick `setInterval` có thể chồng lên nhau dù lock DB vẫn an toàn.
- **Tác động:** Gửi truy vấn dư thừa xuống pool khi hệ thống đang chậm.
- **Đề xuất:** Thêm biến cờ `isSweeping` bỏ qua tick mới khi lần sweep trước chưa hoàn tất.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Chấp nhận — Đã sửa ngay.**

---

### [RV-04] Minor — Maintainability / Error Consistency: Thiếu `required(action, "action")` trong `respondToOffer`
- **Vị trí:** `src/services/waitlistService.js` (`respondToOffer`).
- **Mô tả:** Thiếu `action` trong body trả `"Hành động không hợp lệ"` thay vì `"Thiếu action"` như chuẩn `required(...)` ở các service khác.
- **Tác động:** Thông báo lỗi chưa đồng nhất giữa các API.
- **Đề xuất:** Gọi `required(action, "action")` trước `["accept", "decline"].includes(action)`.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Chấp nhận — Đã sửa ngay.**

---

### [RV-05] Minor — Reliability: `expireOverdueOffers` dừng vòng lặp nếu 1 offer gặp lỗi bất ngờ
- **Vị trí:** `src/services/waitlistService.js` (`expireOverdueOffers`).
- **Mô tả:** Vòng `for (const target of targets)` ném lỗi ngay khi 1 offer gặp sự cố, khiến các offer quá hạn còn lại trong batch chờ tới chu kỳ sweep sau.
- **Tác động:** Độ trễ nhỏ khi có lỗi DB cục bộ trên 1 bản ghi (hiếm gặp vì mỗi offer chạy transaction độc lập).
- **Đề xuất:** Giữ fail-fast khi gọi trực tiếp trong test để không nuốt lỗi, hoặc bổ sung tuỳ chọn cô lập lỗi từng offer ở worker nền nếu mở rộng production.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Hoãn / Chấp nhận ở mức Minor (chưa sửa)** — ghi nhận cho vòng tối ưu sau nếu cần.

---

### [RV-06] Minor — Maintainability & Performance: Trùng lặp điều kiện SQL overlap giờ & thiếu index phụ
- **Vị trí:** `src/repositories/waitlistRepository.js` (`findNextCandidateForUpdate` vs `hasPatientOverlappingAppointment`); `src/db/migrate.js`.
- **Mô tả:** Điều kiện kiểm tra giao nhau `[start_time, end_time)` xuất hiện ở 2 query; bảng `waitlist_entries` và `waitlist_offers` mới chỉ có PK, `unique(entry_id, slot_id)` và `one_pending_offer_per_slot`, chưa có index cho cột tra cứu `(doctor_id, date, status)` hay `(status, expires_at)`.
- **Tác động:** Không ảnh hưởng đúng đắn; trên tập dữ liệu demo vài chục dòng chưa ảnh hưởng hiệu năng (đồng bộ với quyết định tại `doc/data-model.md` §6).
- **Đề xuất:** Giữ nguyên cho MVP; tách SQL predicate / thêm partial index khi dữ liệu vượt ngưỡng demo.
- **Human Decision (đề xuất của AI để Lead duyệt):** **Từ chối thay đổi trong MVP (Giữ nguyên)** — tránh over-engineering theo `doc/data-model.md` §6.

---

## 1b. Lead review bổ sung (Human, đọc lại code độc lập)

Lead chạy lại `npm test` (67/67 pass) và `npm run lint` (pass), đọc `waitlistService.js` và `waitlistRepository.js`. Quyết định với RV-01..06: **chấp nhận RV-01..04 (đã sửa), hoãn RV-05, giữ nguyên RV-06.** Lead bổ sung 3 quan sát mà AI chưa nêu:

- **[LR-01] Major — Business, cần xác nhận:** Bệnh nhân vừa huỷ lịch có thể có entry `waiting` khớp đúng slot vừa huỷ. Lịch đã `cancelled` không tính là trùng giờ, nên code có thể mời lại chính họ. Spec hiện không cấm hay cho phép. **Quyết định:** không sửa trong MVP vì chưa có quy tắc nghiệp vụ được duyệt; ghi là Known Issue/OQ-07 và giao QA kiểm chứng thực tế.
- **[LR-02] Minor — Correctness:** `offerNextForSlot` không kiểm tra slot còn ở tương lai, nên slot quá khứ vẫn có thể được mời. Seed hiện chỉ có slot từ hôm nay trở đi. **Quyết định:** hoãn, ghi Known Issue.
- **[LR-03] Minor — Consistency:** Vì không giữ slot (BR-07), nếu slot được đặt trực tiếp qua `POST /api/appointments`, offer `pending` còn tồn tại tới khi accept (`failed`) hoặc hết hạn. **Quyết định:** chấp nhận theo thiết kế; QA kiểm chứng hành vi.

**Đề xuất AI bị từ chối/điều chỉnh:** RV-06 (thêm index/tách SQL) bị từ chối cho MVP. Đề xuất cô lập lỗi từng offer của RV-05 bị hoãn vì chưa có bằng chứng cần thiết.

---

## 2. Đánh giá Tổng quát theo Trục Review
- **Correctness & BR Compliance:** Đạt (`BR-01`..`BR-08` khớp spec; transaction huỷ/accept/decline/expire giữ nhất quán; lỗi 409 khi hết hạn/mất slot/trùng giờ không làm rollback mất trạng thái `expired`/`failed`).
- **Reliability & Concurrency:** Đạt (chuẩn hoá thứ tự khoá `patients → appointments → slots → waitlist_offers → waitlist_entries`, chống deadlock và race condition cả trên cùng slot lẫn cùng bệnh nhân).
- **Security:** Đạt (`demoAuth` + `requireRole`, kiểm tra quyền sở hữu `patientId` trước và trong transaction, response của patient không lộ `patientPhone`/`patientName` người khác, log sweep không in PII).
- **Test Quality:** Tốt sau khi khử flaky timing ở test #20; bộ regression 47 test giữ nguyên hoàn toàn và pass 100%.

---

## 3. Kết quả Chạy lại Sau Sửa Review (`Rerun`)
- `npm test`: **67 / 67 PASS**, **0 FAIL** (`47` regression + `20` waitlist tests), chạy tuần tự trên PostgreSQL thật.
- `npm run lint`: **PASS** (exit code `0`, 0 warning/error).

## 4. Issue chưa xử lý & Rủi ro còn lại
- **Issue chưa sửa:** `RV-05` (fail-fast từng batch sweep) và `RV-06` (tách helper SQL overlap + index phụ khi dữ liệu lớn).
- **Rủi ro còn lại:**
  1. Nếu `appointmentService.bookAppointment` (luồng đặt thường cũ) được gọi song song với `accept` offer trên hai slot khác nhau của cùng bệnh nhân, `bookAppointment` không kiểm tra trùng giờ (vì phải giữ nguyên hợp đồng cũ).
  2. Chưa test process `node server.js` chạy độc lập với timer `setInterval`; mới test trực tiếp `expireOverdueOffers()`.
  3. Các Open Questions (`OQ-01`..`OQ-06`) như rút tên, đăng ký trùng, đổi lịch cũ, kênh ngoài app chưa có trong MVP.
