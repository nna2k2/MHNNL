# WB-3 · Activity 1 · Bước 4 — Review WL-01

**Human Decision:** Human duyệt xử lý R-01 và R-02 (Major), giữ R-03 (Minor). Quyết định quality gate vẫn Pending.

## Phạm vi và kết luận

Rà tĩnh theo `WB-3_4.pdf` offset 401–472: diff main app so với `dd5a8b8`, cả route/service/repository/test mới chưa tracked; đối chiếu [context đã duyệt §4](01-development-context.md), US-01/Q02–Q03, [coding log](02-coding-log.md) và [unit test report](03-unit-test-report.md). P-01a/b dùng làm tiêu chí pilot, không phải AC chính thức Day02.

- UI gọi đúng API và phân biệt ghi danh với đặt lịch. Route kiểm role `patient`, lấy chủ mục từ auth, không từ body. Service kiểm bác sĩ/ngày/giờ, ánh xạ đúng FK bác sĩ sang 404. Không thấy luồng ghi lịch/slot hoặc phụ thuộc slot trống.
- Migration lưu ngày/giờ địa phương bằng `date`/`time`; unique index có điều kiện khớp conflict target. SQL tham số hóa. Không thấy lỗi Critical trong phạm vi rà tĩnh. Demo auth chỉ phù hợp demo, không phải bằng chứng xác thực production.

## Findings

### R-01 — Major: Biểu mẫu và kết quả ghi danh không tách theo phiên

- **Vị trí:** [`login.js:4–14,74–86`](../../public/js/views/login.js), [`patient.js:36–42,104–122`](../../public/js/views/patient.js), [`index.html:188–195`](../../public/index.html).
- **Tác động:** Đăng xuất chỉ ẩn app shell, không xóa bác sĩ, ngày, giờ hay kết quả. Khi đổi tài khoản cùng tab, người dùng kế tiếp có thể thấy dữ liệu nhập hoặc xác nhận cũ; phản hồi đang chờ cũng có thể cập nhật UI sau khi phiên đã đổi. Chủ bản ghi phía server vẫn lấy từ phiên gửi yêu cầu; đây là lỗi cách ly trạng thái UI, không phải kết luận ghi sai chủ ở DB.
- **Đề xuất:** Reset form và feedback khi đổi phiên; ràng buộc cập nhật feedback với phiên khởi tạo yêu cầu để bỏ phản hồi cũ. Ưu tiên xử lý trước khi Human chốt sẵn sàng QA.

### R-02 — Major: Chưa đủ bằng chứng cho luồng patient qua UI và hai trạng thái lịch

- **Vị trí:** [`patient.js:104–122`](../../public/js/views/patient.js), [`waitlist.unit.test.js:19–69`](../../tests/waitlist.unit.test.js), [Unit Test Report §3](03-unit-test-report.md).
- **Tác động:** Unit test kiểm validation, tham số lưu và ánh xạ lỗi tốt, nhưng test lặp cho mock trả sẵn cùng bản ghi. Unit không thể chứng minh unique index/upsert; smoke trước đã bổ sung bằng chứng concurrency và lịch/slot không đổi, nhưng chưa kiểm thao tác UI và chưa phân biệt bệnh nhân đã có lịch với bệnh nhân chưa có lịch. Chưa thể xác nhận toàn bộ US-01/Q02 từ bằng chứng hiện có.
- **Đề xuất:** Sau khi Human quyết định, bổ sung kiểm chứng lặp lại được cho hai trạng thái lịch qua main app, xác nhận UI đúng, mục lưu đúng chủ/ngày/giờ và lịch/slot không đổi. Giữ kiểm chứng PostgreSQL cho idempotency; không dùng mock làm bằng chứng thay thế.

### R-03 — Minor: Danh sách bác sĩ ghi danh bị chi phối bởi bộ lọc đặt lịch

- **Vị trí:** [`patient.js:21–42`](../../public/js/views/patient.js), [`main.js:127–133`](../../public/js/main.js).
- **Tác động:** Đổi từ khóa/chuyên khoa có thể xóa bác sĩ đã chọn nếu không còn trong kết quả, trong khi ngày/giờ vẫn giữ nguyên. Form không giải thích quan hệ với bộ lọc, dễ khiến người dùng phải chọn lại hoặc chọn nhầm; không phải điều kiện slot trống ở API.
- **Đề xuất:** Tách nguồn lựa chọn bác sĩ cho form hoặc nói rõ form dùng kết quả lọc và thông báo khi lựa chọn bị bỏ.

## Checkpoint Human

- **R-01 đã sửa, rà lại mã:** `login.js` reset form, danh sách bác sĩ và feedback khi đăng xuất, đăng nhập hoặc khôi phục phiên thành công. `patient.js` chỉ áp dụng kết quả tải bác sĩ và phản hồi ghi danh (thành công hoặc lỗi) nếu đối tượng phiên vẫn là phiên khởi tạo. Đây là bảo vệ cập nhật UI, không hủy giao dịch đã gửi. Chưa có kiểm tra tương tác đổi phiên trực tiếp.
- **R-02 đã bổ sung bằng chứng:** [`waitlist-ui.integration.test.js`](../../tests/waitlist-ui.integration.test.js) chạy handler UI thật với DOM tối thiểu mô phỏng, gọi Express/PostgreSQL 16 thật. Hai ca có lịch và chưa có lịch đều hiện xác nhận, lưu đúng chủ/bác sĩ/ngày/giờ và không đổi snapshot lịch/slot. Kiểm HTML có form/trường; không kiểm click, gắn sự kiện hay render trong browser. Reset dữ liệu test/dev cập nhật `seed.js` để truncate bảng waitlist cùng các bảng tham chiếu.
- **R-03 giữ nguyên:** Bộ lọc vẫn ảnh hưởng lựa chọn bác sĩ; demo auth vẫn chỉ dùng demo.
- **Chạy lại:** `npm test` trên PostgreSQL 16 tạm: 62/62 đạt (13 unit WL-01, 47 regression baseline, 2 tích hợp handler UI), không bỏ qua. `npm run lint` và `git diff --check` đạt. Smoke concurrency Bước 2 là bằng chứng riêng, không tính vào lượt chạy này.
- **Checkpoint:** Xem [Bước 5](05-development-handoff.md). Human chưa quyết định bàn giao; chưa làm Activity 2.
