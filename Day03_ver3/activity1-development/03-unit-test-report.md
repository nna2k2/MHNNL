# WB-3 · Activity 1 · Bước 3 — Unit Test Report WL-01

## 1. Phạm vi và cách chạy

Human đã duyệt Bước 2. Theo WB-3_4.pdf, tr. 9–10, kiểm hành vi WL-01 trên service và repository thật của main app; chỉ mock `src/db/pool.js:query`, không kết nối PostgreSQL hoặc chạy Express. Căn cứ [Development Context](01-development-context.md): US-01, Q02–Q03, P-01a/b (tiêu chí pilot, không phải AC chính thức Day02), và quyết định Human §4.

Test: [`tests/waitlist.unit.test.js`](../../tests/waitlist.unit.test.js). Chạy `node --test tests/waitlist.unit.test.js`: **13 chạy, 13 đạt, 0 lỗi, 0 bỏ qua**. `npm run lint` và `git diff --check` đạt. Không chạy toàn bộ `npm test`.

## 2. Scenario, kỳ vọng và mock

1. **Ghi danh hợp lệ (1) — US-01, Q02–Q03, P-01a.** Mock DB trả mục `waiting`. Kỳ vọng trả đúng mục, truyền đúng patient/doctor và giữ nguyên ngày nhuận hợp lệ, hai giờ địa phương; một thao tác lưu, không cần đọc lịch/slot.
2. **Đầu vào sai (9) — quyết định §4: 400.** Thiếu doctor ID, ID lẻ, ID bằng 0, ID vượt miền integer, ngày không tồn tại, giờ `24:00`, thiếu giờ kết thúc, hai giờ bằng nhau, giờ kết thúc trước giờ bắt đầu. Mỗi ca kỳ vọng lỗi 400 và không gọi DB; mock báo lỗi nếu bị gọi.
3. **Bác sĩ không tồn tại (1) — quyết định §4: 404.** Mock DB trả lỗi khóa ngoại của doctor. Kỳ vọng service ánh xạ thành 404.
4. **Gửi lặp (1) — quyết định §4: trả mục `waiting` hiện có.** Mock DB trả cùng mục cho hai lần ghi cùng dữ liệu. Kỳ vọng lần lặp trả cùng ID và dữ liệu; test kiểm cách phản hồi, không chứng minh unique index hoặc xử lý đồng thời.
5. **Lỗi DB khác (1) — ranh giới quy tắc 404.** Mock lỗi khóa ngoại patient. Kỳ vọng giữ lỗi gốc, không báo nhầm bác sĩ không tồn tại.

## 3. Giới hạn và bằng chứng riêng

- Unit chỉ thấy một lần gọi DB cho đường thành công; không xác nhận bảng `appointments`/`slots` không đổi. [Smoke Bước 2](02-coding-log.md) chạy Express + PostgreSQL thật: tám yêu cầu song song trả cùng ID, một hàng `waiting`, snapshot lịch/slot không đổi. Không cộng smoke vào 13 test; không chạy lại smoke ở Bước 3.
- P-01a chỉ bao phủ phần service/repository, chưa kiểm riêng hai trường hợp bệnh nhân có lịch và chưa có lịch bằng dữ liệu tích hợp hoặc thao tác UI. P-01b (role và chủ mục từ auth) ngoài tầng unit này; smoke trước đã kiểm 401/403 và chủ mục, không phải unit test. Không xác nhận migration/SQL bằng mock.

**Checkpoint:** Human rà độ bao phủ, kết quả và giới hạn rồi quyết định có sang Code Review không. Chưa làm Bước 4 hay Activity 2.
