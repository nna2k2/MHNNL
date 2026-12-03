# Development Handoff — CT-01: Waitlist → Offer → Booking (WB3 Activity 1 · Bước 5)

## 1. Quality Gate Evaluation (6 Tiêu chí)

| # | Tiêu chí | Đánh giá | Bằng chứng cụ thể |
|---|---|---|---|
| 1 | **Phạm vi (Scope)** | **Đạt** | Đã hoàn thành đầy đủ backend slice **CT-01**: migration 2 bảng + index; 5 API `/api/waitlist`, `/api/my-waitlist`, `/api/my-offers`, `/api/offers/:id/respond`; kích hoạt FIFO trong `appointmentService.cancelAppointment` khi `patient` huỷ; sweep `expireOverdueOffers()` và `setInterval().unref()` trong `server.js`. UI (`CT-02`), notification ngoài app (`CT-03`), và Open Questions (`CT-04`) không nằm trong scope và đã ghi rõ chưa làm. Không sửa `tests/regression-core.test.js`. |
| 2 | **Tuân thủ BR / AC** | **Đạt** | Đáp ứng `BR-01`..`BR-08`, `US-01`..`US-04` (`AC-01.1..01.4`, `AC-02.1..02.5`, `AC-03.1..03.6`, `AC-04.1..04.3`), `NFR-01`..`NFR-08`. Tuân thủ kiến trúc Route → Service → Repository, không ORM, lỗi tiếng Việt qua `httpError`, `camelCase` ở API. Chi tiết đối chiếu tại `Day03/activity1-development/coding-log.md` và `api-specification.md`. |
| 3 | **Unit / Behavior Test đã chạy** | **Đạt** | Chạy thật `npm test` trên PostgreSQL Docker (`55432`) không mock: **67 / 67 PASS** (`47` test regression cũ + `20` test mới trong `tests/waitlist.test.js`). Chạy `npm run lint`: **PASS** (exit code 0). Chi tiết tại `Day03/activity1-development/unit-test-report.md`. |
| 4 | **Code Review đã hoàn tất** | **Đạt** | Đã tự review độc lập tại `Day03/activity1-development/review-report.md` (6 findings: 2 Major, 4 Minor), đã sửa 4 issue hợp lý (`RV-01`..`RV-04`), ghi rõ `Human Decision` đề xuất cho Lead và đã chạy lại toàn bộ test + lint sau khi sửa. |
| 5 | **Không còn lỗi Critical** | **Đạt** | `0` issue Critical phát hiện hoặc tồn đọng. Hai issue Major (`RV-01` khoá slot trước check quyền, `RV-02` flaky test sweep) đã được khắc phục và kiểm chứng qua rerun. |
| 6 | **Hạn chế & Rủi ro đã ghi nhận** | **Đạt** | Đã ghi nhận đầy đủ giả định API/trạng thái, giới hạn kiểm thử concurrency 2 offer `pending` cùng slot do `one_pending_offer_per_slot`, rủi ro trùng giờ giữa luồng đặt thường cũ và luồng accept offer, và danh sách task chưa làm. |

---

## 2. Kết luận Quality Gate
- **AI đề xuất:** **PASS**
- **Quyết định của Human (lead):** **PASS — Ready for QA, kèm rủi ro đã biết.** Căn cứ: lead chạy lại độc lập `npm test` = 67/67 pass và `npm run lint` pass; không còn issue Critical. Bàn giao kèm LR-01..LR-03 trong `review-report.md` (đặc biệt LR-01: bệnh nhân vừa huỷ có thể được mời lại chính slot đó; spec chưa quy định). QA phải kiểm chứng các điểm này, không coi là đã đạt.

---

## 2b. Cập nhật sau QA

QA phát hiện `DEF-02` (ID vượt INT32 làm API trả 500). Lead đã sửa `parsePositiveInt` trong `src/services/waitlistService.js`; `npm test` vẫn 67/67 pass sau sửa. Chi tiết: `Day03/activity2-qa/test-analysis-report.md`.

---

## 3. Known Issues & Lưu ý cho QA
1. **Chưa có UI & Kênh thông báo ngoài app:** QA kiểm thử tính năng qua REST API (`X-Demo-User-Id`) và kiểm tra lời mời in-app qua `GET /api/my-offers`.
2. **Đặt trùng khi chạy luồng đặt thường (`POST /api/appointments`):** `bookAppointment` giữ nguyên hành vi cũ (chỉ khoá theo `slot_id`, không chặn bệnh nhân đặt 2 slot khác nhau trùng giờ); kiểm tra trùng giờ chỉ áp dụng cho luồng mời & accept waitlist (`BR-04`, `AC-02.5`, `AC-03.6`).
3. **Trạng thái `waitlist_entries` khi offer `failed`:** Theo giả định đã ghi trong `coding-log.md`, entry quay về `waiting` (thay vì kẹt `offered`) để tiếp tục chờ slot khác cùng ngày; nếu Lead muốn trạng thái khác cần điều chỉnh trước khi ghép UI.
4. **Cấu trúc payload khi `accept` offer:** `POST /api/offers/:id/respond` trả `{ data: { ...offer, appointment } }` (trường `appointment` lồng trên object offer).
5. **Chưa hỗ trợ rút tên waitlist / chặn đăng ký trùng / huỷ lịch cũ khi đổi lịch / kích hoạt khi staff huỷ:** Đều là các Open Questions (`OQ-01`..`OQ-06`) ngoài scope MVP, QA không coi là bug nếu chưa có spec bổ sung.
6. **Chính sách quá hạn & Sweep nền:** `WAITLIST_OFFER_MINUTES` mặc định `30`; timer `setInterval` mặc định `60000ms` (`WAITLIST_SWEEP_INTERVAL_MS`) chỉ chạy khi khởi động trực tiếp `node server.js`, không chạy khi `require("../server")` trong test.
