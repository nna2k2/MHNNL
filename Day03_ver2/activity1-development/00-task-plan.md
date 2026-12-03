# WB-3 · Activity 1 · Bước 0 — Task Planning và Decomposition

**Human đã duyệt WL-05 làm trước, gồm nền PostgreSQL của WL-00 cần cho pilot và UI staff. US-01/02 vẫn trong phạm vi tổng, không thuộc pilot. Gate T10a cũ không áp dụng.** Ủy quyền hiện tại chỉ đến Bước 1.

## Căn cứ và phạm vi

- `WB-3_4.pdf`, tr. 5–6: phân rã thành task có thể triển khai độc lập; ghi mục tiêu, US/AC, component, dependency, ưu tiên và độ phức tạp; xếp thứ tự và đề cử đúng một task workshop để Human review. Sau khi thống nhất mới xây Development Context riêng cho task được chọn ở Bước 1.
- Day02: [User Stories](../../Day02/activity1-requirements/03-UserStories.md), [Business Rules](../../Day02/activity1-requirements/02-BusinessRules.md), [Acceptance Criteria](../../Day02/activity1-requirements/04-AcceptanceCriteria.md), [Architecture Blueprint](../../Day02/activity2-architecture/04-ArchitectureBlueprint.md), [Design Context](../../Day02/activity2-architecture/06-DesignContext.md). Day02 là căn cứ workshop, không phải Frozen Spec. Giữ phần kiến trúc cùng main app MedBook (UI, Express/auth hiện có và PostgreSQL); mô tả checkout Day02 không xác nhận runtime hiện tại.
- **Trong scope tổng:** Patient tự ghi danh chờ khám và tự rút mục của mình (US-01/02); staff chỉ xem tên bệnh nhân, bác sĩ, khung giờ mong muốn và trạng thái (US-05). Không thu thập mới, sao chép vào mục chờ hoặc trả qua API/UI waitlist số điện thoại hay thông tin y tế. Không thêm vai trò hoặc quyền ghi cho staff.
- **Ngoài scope:** US-03/04, offer, tìm ứng viên/FIFO, ghép slot, thông báo, timeout/sweep, kích hoạt từ nguồn slot, tự động đặt/đổi lịch và mọi thay đổi luồng lịch hẹn/slot hiện tại. Ghi danh thể hiện nhu cầu, không đặt/giữ slot; bệnh nhân đã có lịch vẫn có thể ghi danh theo Q02, không nối với luồng đổi lịch.

## 1. Coding tasks và truy vết

`D02:` chỉ mã trong Day02. Day02 chưa có AC riêng cho US-01/02; `P-01a/b`, `P-02a/b` là tiêu chí kiểm đề xuất, chưa phải AC chính thức. P0 = nền/luồng ưu tiên; P1 = làm sau, vẫn phải bàn giao. Complexity là ước lượng. Dependencies là điều kiện tích hợp; từng task có thể kiểm riêng bằng fixture hoặc repository giả lập.

### WL-00 — Nền lưu mục chờ PostgreSQL
- **Mục tiêu:** Rà schema thực tế; tái sử dụng hoặc bổ sung migration/repository tối thiểu cho chủ mục, bác sĩ, khung giờ mong muốn và trạng thái. Lấy tên từ hồ sơ có sẵn; không sao chép thông tin ngoài scope. Không làm UI, route hay dữ liệu offer.
- **US/AC:** Hỗ trợ `D02:US-01/02/05`, `P-01a`, `P-02a`, `D02:AC-05-01`. Kiểm lưu/đọc mục và cập nhật trạng thái theo chủ sở hữu trực tiếp trên PostgreSQL test, không cần UI.
- **Component:** PostgreSQL/migration, Waitlist Repository. **Deps:** Không có. **Priority:** P0. **Complexity:** Medium.

### WL-01 — Patient tự ghi danh
- **Mục tiêu:** Patient chọn bác sĩ và khung giờ trên UI; backend lấy chủ mục từ phiên đăng nhập và lưu mục chờ. Không thay đổi lịch hẹn/slot; không làm luồng rút hoặc màn staff.
- **US/AC:** `D02:US-01`, Q02–Q03 (bác sĩ/khung giờ, không kế thừa thuật toán xét). `P-01a`: patient thấy xác nhận, mục lưu cho chính mình, kể cả khi đã có lịch. `P-01b`: người không có quyền patient không thể ghi danh; dữ liệu gửi lên không thể gán mục cho patient khác.
- **Component:** UI patient, Express/auth, Waitlist Service/Repository. **Deps:** WL-00. **Priority:** P0. **Complexity:** Medium.

### WL-02 — Patient tự rút mục của mình
- **Mục tiêu:** Hiện mục của patient đang đăng nhập để chọn rút. Backend kiểm chủ sở hữu và kết thúc trạng thái chờ. Không mở quyền đọc danh sách staff hay chốt chính sách xóa/lưu ở Bước 0.
- **US/AC:** `D02:US-02`, Q02. `P-02a`: patient rút mục đang chờ của mình; sau tải lại, mục không còn ở trạng thái đang chờ. `P-02b`: patient không xem/rút được mục của người khác; yêu cầu trái quyền không đổi dữ liệu.
- **Component:** UI patient, Express/auth, Waitlist Service/Repository. **Deps:** WL-00; kiểm bằng mục dựng sẵn, không cần WL-01. **Priority:** P1. **Complexity:** Medium.

### WL-05 — Staff xem danh sách chờ chỉ đọc
- **Mục tiêu:** Màn staff đọc mục chờ thật từ PostgreSQL qua API dành riêng cho staff. Mỗi mục chỉ trả/hiện bốn trường Human đã chốt: tên bệnh nhân, bác sĩ, khung giờ mong muốn, trạng thái. Kiểm cả API và UI; không chỉ ẩn trường trên UI. Không thêm thao tác ghi.
- **US/AC:** `D02:US-05`, `D02:AC-05-01` (danh sách đọc được; bốn trường là quyết định scope mới cho phần liên quan của Q11), `D02:AC-05-03` (patient bị chặn tại UI và khi gọi API trực tiếp; không cấp quyền mới cho Doctor/Admin). `D02:AC-05-02` chỉ giữ phần staff xem được độc lập với slot; không nhận hoàn thành AC gốc vì nhánh tìm ứng viên ngoài scope.
- **Component:** UI staff, Express/auth, Waitlist Service/Repository chỉ đọc, truy vấn hồ sơ và bác sĩ. **Deps:** WL-00; kiểm với fixture PostgreSQL, không cần WL-01/02. **Priority:** P0. **Complexity:** Medium.

## 2. Dependency và thứ tự

1. WL-00 trước để xác nhận nền dữ liệu dùng chung.
2. Sau WL-00, ưu tiên WL-05 cho pilot. WL-01 và WL-02 độc lập nhau sau WL-00; có thể làm song song ngoài lượt workshop pilot.
3. Khi đủ ba lát cắt, kiểm tích hợp: Patient A ghi danh → staff thấy đúng bốn trường → Patient B không thể rút mục của A hoặc đọc danh sách staff → A tự rút → mục không còn trạng thái đang chờ. Lịch hẹn/slot không đổi. Việc hiện mục đã rút trên màn staff tùy quyết định Human.

## 3. Đề cử một pilot

**WL-05 — Staff xem danh sách chờ chỉ đọc.** Lát cắt UI–API–PostgreSQL kiểm được phân quyền và giới hạn dữ liệu ngay trên main app, không cần luồng ghi patient hay automation. Giới hạn ở danh sách cơ bản với fixture PostgreSQL dev/test. Điều kiện: WL-00 đã sẵn sàng hoặc checkout có nền PostgreSQL tương đương được xác minh. Mock dùng để kiểm riêng auth, không thay pilot tích hợp. US-01/02 vẫn nằm trong scope tổng, không chọn làm pilot thứ hai.

## Human Review / checkpoint

- **Gate Bước 0: Human đã chọn WL-05 làm trước, bao gồm nền PostgreSQL cần cho đọc danh sách và UI staff.** WL-00 là nền kỹ thuật trong cùng pilot, không phải pilot thứ hai. US-01/02 vẫn thuộc scope tổng; tiêu chí đề xuất chờ xác nhận trước các task tương ứng.
- **Gate T10a cũ không áp dụng.** Không kế thừa duyệt Bước 1/2 cũ. Chuyển riêng sang [Bước 1 — Development Context WL-05](01-development-context.md), chưa duyệt coding hay Activity 2. Bốn trường staff đã chốt; các quyết định kỹ thuật và Q11 còn mở không tự chốt.
