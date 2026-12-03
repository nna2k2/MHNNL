# WB-3 · Activity 1 · Bước 4 — AI-Assisted Code Review

**Task:** `T10a` — kiểm biên đọc fixture staff. **Nguồn quy trình:** `WB-3_4.pdf`, offset 401–472. **Checkpoint:** Human đã duyệt Bước 3 và chọn kiểm hồi quy R1, giữ nguyên R2–R3. Review và kiểm thử phòng thủ; không sửa source/test.

## Kết luận theo context

Đối chiếu [Development Context](01-development-context.md), [Coding Log](02-coding-log.md) và [Unit Test Report](03-unit-test-report.md). Day02 là căn cứ workshop, không phải Frozen Spec WB-3. Thứ tự xác thực → `requireRole("staff")` → đọc fixture phù hợp `D02:US-05`, `D02:Q05`, BR role và lát cắt `D02:AC-05-03`. Staff được đọc, patient đã xác thực nhận `403` trước khi đọc, request thiếu danh tính nhận `401`. Không có phát hiện Critical. Không xác nhận AC-05-01/02 với dữ liệu thật, UI, auth production hay contract waitlist; Q11 vẫn mở.

- [`02-t10a-workshop.js`](02-t10a-workshop.js) là source app fixture Bước 2, không mở listener và không được mount trong `server.js:1–36`. Danh tính lấy từ fixture phía server. Không dùng app này làm API thật.
- [`03-t10a-workshop.test.js`](03-t10a-workshop.test.js) là test Bước 3, không phải bản triển khai thứ hai. Nó import source Bước 2, bind loopback, thay tầng đọc bằng stub/spy, kiểm status, payload và số lượt đọc. Ba ca có ý nghĩa cho phạm vi T10a; không kiểm auth qua DB.
- So với baseline Git, `src/middleware/demoAuth.js:1–16` chuyển middleware sang factory và lazy-load `authService` trong adapter mặc định. Export `demoAuth`, header, gán `req.user` và chuyển lỗi qua `next` vẫn giữ theo đọc mã; `src/services/authService.js:31–44` không đổi. Không suy ra kết quả hồi quy từ đối chiếu tĩnh.

## Issues và đề xuất AI

### R1 — Major · Chưa có bằng chứng hồi quy cho auth dùng chung

- **Vị trí:** `src/middleware/demoAuth.js:1–16`, `src/services/authService.js:31–44`, `02-t10a-workshop.js:23–27`, `tests/regression-core.test.js:51–60,87–118,213–223`.
- **Tác động:** Workshop truyền resolver riêng nên ba ca pass không kiểm adapter `demoAuth` mặc định hoặc hành vi auth của server chính. Thay đổi middleware dùng chung có phạm vi ảnh hưởng tới `/api/me`, doctors/slots và appointments. Chưa thấy lỗi hồi quy khi đọc mã; thiếu bằng chứng runtime là vấn đề ưu tiên.
- **Đề xuất:** Human xác nhận chạy suite hồi quy hiện có trên DB test cô lập, có thể reset; suite reset/seed trước mỗi ca. Kiểm kết quả luồng danh tính hợp lệ, lỗi `401` hiện hữu và role guard; không đưa test T10a vào `regression-core.test.js`.

### R2 — Minor · Thiếu ca danh tính được gửi nhưng không có trong fixture

- **Vị trí:** `02-t10a-workshop.js:11–15`, `03-t10a-workshop.test.js:7–11,24–33`.
- **Tác động:** Ca thiếu header không bảo đảm resolver tiếp tục từ chối danh tính không khớp và dừng trước tầng đọc.
- **Đề xuất:** Sau khi Human duyệt, bổ sung ca fixture không khớp trong suite workshop; kiểm `401`, không có `data`, số lượt đọc bằng 0. Không coi đây là test parser hay lookup của auth mặc định.

### R3 — Minor · Chưa kiểm nhánh lỗi tầng đọc

- **Vị trí:** `02-t10a-workshop.js:28–39`, `03-t10a-workshop.test.js:13–33`.
- **Tác động:** Stub luôn thành công nên chưa khóa việc chuyển lỗi đọc sang phản hồi `500` chung, không kèm dữ liệu fixture hoặc chi tiết lỗi nội bộ.
- **Đề xuất:** Sau khi Human duyệt, thêm ca staff với stub đọc từ chối, kiểm phản hồi lỗi chung và số lượt gọi đọc bằng 1. Giữ hành vi này trong workshop, không chốt contract API thật.

## Human Decision và trạng thái

- **Human Decision:** Kiểm hồi quy cho R1 (Major); giữ R2–R3 (Minor), không sửa source/test. Quyết định Quality Gate cuối cùng vẫn Pending.
- **Đã xử lý:** R1 — bổ sung bằng chứng kiểm thử; không phát hiện hồi quy trong suite đã chạy. **Còn mở:** R2, R3.
- **Unit tests chạy lại:** `node --test Day03_ver2/activity1-development/03-t10a-workshop.test.js` — 3/3 pass, 0 fail/skip/cancel, exit 0.
- **Hồi quy core:** `npm.cmd test` — 47/47 pass, 0 fail/skip/cancel, exit 0. PostgreSQL 16 dùng container tạm, cổng ngẫu nhiên chỉ bind loopback, DB `medbook_test` riêng; container đã dọn. Lần chuẩn bị đầu gặp lỗi quoting PowerShell ở bước kiểm DB; chưa chạy suite trong lần đó, container đã dọn. Lần kế tiếp chạy đủ suite. Không dùng DB sẵn có hay dữ liệu thật.
- **Rủi ro còn lại / QA:** Kết quả chỉ áp dụng các ca đã chạy; giữ fixture cô lập và Q11 mở. Xem [Development Quality Gate](05-development-handoff.md). Chưa bàn giao QA, chưa Activity 2.
