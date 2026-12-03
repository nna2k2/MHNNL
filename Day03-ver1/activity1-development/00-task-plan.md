# WB-3 · Activity 1 · Bước 0 — Task Planning & Decomposition

**Căn cứ:** WB-3 tr. 3–6 cho quy trình và thứ tự đầu ra; [Day02](../../Day02/README.md) là baseline nghiệp vụ workshop theo yêu cầu, cụ thể là [BR và R-01–03](../../Day02/activity1-requirements/02-BusinessRules.md), [US](../../Day02/activity1-requirements/03-UserStories.md), [AC](../../Day02/activity1-requirements/04-AcceptanceCriteria.md), [backlog](../../Day02/activity1-requirements/06-PrioritizedBacklog.md), [Blueprint](../../Day02/activity2-architecture/04-ArchitectureBlueprint.md) và [checkpoint bàn giao](../../Day02/activity2-architecture/06-DesignContext.md). Không nhập mã US/AC, hợp đồng hay quy tắc từ package mẫu WB-3 hoặc Day03 cũ. Day02 đã chốt hồ sơ workshop, chưa duyệt triển khai.

**Kiến trúc:** A đã chọn **chỉ cho workshop**: Express/PostgreSQL hiện có, điều phối đồng bộ trong ứng dụng, sweep nội bộ cho timeout/tái xét. B (worker nhận sự kiện bền) và C (đối soát định kỳ làm cơ chế điều phối chính) là phương án không được chọn; sweep của A không biến A thành C. Các route waitlist được Day02 ghi nhận trong checkout là ứng viên tái sử dụng, không phải hợp đồng đã duyệt, bằng chứng runtime hay mã đã commit.

## 1. Danh sách Coding Tasks — Chia feature thế nào?

US-01–05 đều **Must** theo Human, kể cả US-05. Ưu tiên dưới đây là đề xuất **thứ tự thực hiện**, không đổi MoSCoW: P1 nền tảng hoặc luồng lõi; P2 nhánh độc lập hoặc tích hợp sau. Độ phức tạp là ước lượng tương đối, không phải cam kết thời gian. Các task có đầu ra riêng và có thể kiểm tra bằng dữ liệu giả ở ranh giới; AC chia giữa các task chỉ hoàn tất khi tích hợp đủ.

### T01 — Ghi danh bệnh nhân chưa có lịch
- **Mục tiêu:** Bệnh nhân đã đăng nhập tự ghi danh chờ khám cho bác sĩ và khung giờ mong muốn của mình; tạo mục `waiting`. Khoanh đúng luồng API–lưu trữ, không bắt buộc làm UI trong slice này.
- **US/AC:** Phần US-01, Q02–Q03, Blueprint M0. **Chưa có AC riêng được duyệt.** Q11 còn mở.
- **Thành phần:** Auth patient, ứng viên `POST /api/waitlist`, waitlist service/repository, `waitlist_entries`, danh mục bác sĩ.
- **Phụ thuộc:** Không có task mới; dùng nền auth/danh mục/DB. **Ưu tiên:** P1. **Độ phức tạp:** Low (slice hẹp, giả định điểm reuse phù hợp).

### T02 — Hoàn thiện ghi danh cho người muốn đổi lịch và UI ghi danh
- **Mục tiêu:** Phục vụ nhóm thứ hai đã chốt của US-01; cho cả hai nhóm tự ghi danh qua MedBook. Không đặt, hủy hoặc đổi lịch tại thời điểm ghi danh.
- **US/AC:** Phần còn lại của US-01, Q02–Q03, M0; **chưa có AC riêng được duyệt**. Chờ xác nhận cách nhận diện lịch cũ và trường/validate Q11.
- **Thành phần:** UI patient, auth, waitlist API/service/repository, dữ liệu lịch cũ và mục chờ.
- **Phụ thuộc:** T01. **Ưu tiên:** P2. **Độ phức tạp:** Medium.

### T03 — Tự rút mục chờ
- **Mục tiêu:** Bệnh nhân tự rút mục của mình để mục đó không còn được xét. Kiểm riêng ca chưa có offer; không chốt kết quả khi đang có offer hoặc tranh với accept/expiry.
- **US/AC:** US-02, Q02, Blueprint A7; **chưa có AC riêng được duyệt**. Hợp đồng rút và nhánh offer còn mở (R-04); Q11 còn mở về lưu dữ liệu.
- **Thành phần:** UI patient, Express/auth, waitlist service/repository, mục chờ và ranh giới offer.
- **Phụ thuộc:** T01 cho nhánh chưa có offer; nhánh có offer cần Human chốt R-04 và tích hợp T06/T07/T08. **Ưu tiên:** P2. **Độ phức tạp:** High cho toàn task; nhánh chưa có offer có thể tách ra kiểm riêng.

### T04 — Xét slot và ứng viên, tạo offer đúng thứ tự
- **Mục tiêu:** Lọc đúng bác sĩ/khung giờ/không trùng lịch đang hoạt động khác; xét slot sớm nhất, đồng giờ theo thứ tự ghi nhận slot; từng slot chọn FIFO, đồng hạng theo thứ tự ghi nhận mục chờ. Không có ứng viên thì giữ `available`; bảo đảm tối đa một offer hiệu lực mỗi bệnh nhân và mỗi slot, cùng khả năng bỏ qua người đã từ chối/hết hạn cho cùng slot/cùng đợt.
- **US/AC:** US-03 AC-03-02/03/04/08; nền cho US-04 AC-04-09; R-02. Định danh đợt/thứ tự bền cần xác nhận, không suy từ ID.
- **Thành phần:** Waitlist service/repository, PostgreSQL, slot/appointment reads, dữ liệu thứ tự/đợt.
- **Phụ thuộc:** T01 cho mục chờ; kiểm lõi bằng slot giả trước T05, tích hợp tái xét với T07. **Ưu tiên:** P1. **Độ phức tạp:** High.

### T05 — Nối ba nguồn slot vào điều phối A
- **Mục tiêu:** Kết nối hủy theo luồng hiện có và chạy riêng hai nguồn mô phỏng (đổi lịch bác sĩ, điều chỉnh kế hoạch khám) qua cùng điểm gọi nội bộ. Giữ quyền hủy, không mở slot còn lịch hoạt động; rà ranh giới sau commit và phục hồi khi mất lượt gọi, không chốt cơ chế/schema/rollback còn mở.
- **US/AC:** US-03 AC-03-01/07, R-01 và BR hủy; đầu-cuối AC-03-01 cần T06. Mô phỏng không xác nhận tích hợp production.
- **Thành phần:** Appointment/slot service, waitlist orchestration, hai điểm kích hoạt mô phỏng nội bộ, sweep/dấu vết phục hồi nếu được xác nhận.
- **Phụ thuộc:** T04; tích hợp sweep với T07. **Ưu tiên:** P1. **Độ phức tạp:** High.

### T06 — Hiển thị offer của chính bệnh nhân trong MedBook
- **Mục tiêu:** Công bố và cho bệnh nhân xem offer của mình; không lộ offer người khác; không gửi email/SMS. Phối hợp hợp đồng hiệu lực trên đường đọc với T07/T08; không tự chốt cách hiển thị offer mất hiệu lực.
- **US/AC:** US-03 AC-03-01/06; phần đọc của US-04 AC-04-10/11. Q08/Q11 về hiển thị/trường còn mở; T kỹ thuật cần Human xác nhận.
- **Thành phần:** UI patient, auth/ownership, ứng viên `GET /api/my-offers`, waitlist service/repository.
- **Phụ thuộc:** T04 hoặc offer giả để kiểm độc lập; đầu-cuối ba nguồn cần T05, hiệu lực cần T07/T08. **Ưu tiên:** P1. **Độ phức tạp:** Medium.

### T07 — Vòng đời phản hồi: quyền, từ chối, hết hạn, phản hồi lặp
- **Mục tiêu:** Chỉ chủ offer tự phản hồi trong MedBook; decline/expiry giữ mục chờ và xét tiếp nếu slot còn trống, không mời lại cùng người/slot/đợt. Hết hiệu lực đúng T+60 và từ chối phản hồi tại/sau mốc; sweep xử lý tiếp, không quyết định hiệu lực. Phản hồi lặp không tạo giao dịch đặt/đổi mới.
- **US/AC:** US-04 AC-04-05/06/09/10/12 và phần phản hồi trái quyền của AC-04-08; R-02/R-03. Mốc kỹ thuật T và hợp đồng lỗi/phản hồi lặp vẫn mở.
- **Thành phần:** UI offer, ứng viên `POST /api/offers/:id/respond`, auth/ownership, waitlist service/repository, sweep nội bộ.
- **Phụ thuộc:** T04 cho xét tiếp theo đợt; T06 cho giao diện; phối hợp T08 để kiểm phản hồi lặp qua luồng đặt/đổi thật. **Ưu tiên:** P1. **Độ phức tạp:** High.

### T08 — Chấp nhận offer: đặt/đổi lịch nguyên tử, xử lý tranh chấp slot
- **Mục tiêu:** Accept hợp lệ tạo lịch và slot `booked`, kết thúc mục chờ, không tự xác nhận. Khi đổi, chỉ hủy lịch cũ/trả slot cũ sau khi đặt mới thành công, trong cùng giao dịch; xung đột hoặc lỗi giữ nguyên lịch cũ, không tạo lịch sai. Offer không giữ slot; đặt trực tiếp hợp lệ vẫn chạy và làm offer mất hiệu lực ngay; giữ 409 của booking baseline, không áp đặt 409 cho phản hồi offer.
- **US/AC:** US-03 AC-03-05; US-04 AC-04-01/02/04/07/11/13 và tích hợp AC-04-12; Q06/Q08/R-03 và BR đặt/hủy. Nhánh đổi cần xác nhận tham chiếu lịch cũ; lỗi/hiển thị offer vẫn mở.
- **Thành phần:** API/UI phản hồi, appointment/slot và waitlist service/repositories, PostgreSQL/giao dịch, luồng đặt trực tiếp.
- **Phụ thuộc:** T07 cho quyền/hiệu lực, T02 cho nhánh đổi, T06 cho kiểm hiệu lực đường đọc; đặt mới có thể kiểm với offer giả. **Ưu tiên:** P1. **Độ phức tạp:** High.

### T09 — Xác nhận bởi staff và điểm báo bác sĩ
- **Mục tiêu:** Giữ luồng staff xác nhận `booked` → `confirmed`, không xác nhận lịch `cancelled`, chặn patient xác nhận. Giữ nghĩa vụ báo bác sĩ khi staff xác nhận; chờ Human xác nhận kênh và bằng chứng workshop, không giả định có Notification Service hoặc kênh mới.
- **US/AC:** US-04 AC-04-03 và phần xác nhận trái quyền của AC-04-08; BR xác nhận, Q09.
- **Thành phần:** Auth/role, API/service xác nhận, appointment DB, điểm tích hợp báo bác sĩ.
- **Phụ thuộc:** Kiểm độc lập với lịch `booked` giả; T08 cho luồng đầu-cuối. **Ưu tiên:** P2. **Độ phức tạp:** Medium.

### T10 — Staff xem danh sách chờ
- **Mục tiêu:** Staff xem mục chờ đang hoạt động kể cả khi không có ứng viên phù hợp và slot vẫn `available`; patient không được truy cập. Không thêm quyền gửi/phản hồi offer, thao tác điều phối mới hoặc role Doctor/Admin.
- **US/AC:** US-05 AC-05-01/02/03; Q05/Q10; trường và phạm vi dữ liệu staff còn mở theo Q11.
- **Thành phần:** UI staff, auth/role, ứng viên `GET /api/waitlist`, waitlist service/repository.
- **Phụ thuộc:** T01 cho dữ liệu ghi danh thật (hoặc fixture); T04 cho kịch bản không ứng viên đầu-cuối. **Ưu tiên:** P2. **Độ phức tạp:** Medium.

## 2. Dependency và thứ tự triển khai — Làm theo trình tự nào?

1. **T01 trước:** tạo dữ liệu mục chờ và điểm kiểm hẹp. Đây là task duy nhất đề xuất cho lượt workshop này.
2. **Sau T01, chia nhánh:** T02 hoàn thiện ghi danh; T03 nhánh chưa có offer và T10 phần đọc staff có thể làm song song nếu các điều kiện tương ứng đã được chốt. T04 đi theo đường lõi điều phối.
3. **Sau T04:** T05 nối ba nguồn, T06 hoàn thiện hiển thị; có thể làm song song và hội tụ tại AC-03-01/07. Làm T07 sau khi có logic xét tiếp và ranh giới đọc/phản hồi. Sau T05/T07, kiểm chung đường phục hồi theo thiết kế được Human xác nhận.
4. **Sau T07:** T08 đặt mới trước, nhánh đổi sau khi T02 và tham chiếu lịch cũ sẵn sàng. T09 có thể kiểm từ lịch giả sớm hơn, sau đó nối với lịch do T08 tạo. Hoàn tất T03 nhánh có offer chỉ khi R-04 được chốt và có T06/T07/T08 để kiểm tranh chấp. Nối T10 với ca không ứng viên của T04.

Phụ thuộc tích hợp không biến thành phụ thuộc vòng: T04 chọn ứng viên theo dữ liệu/đầu vào đã có, T07 gọi lại T04 khi cần xét tiếp; T05 nối nguồn trước, phục hồi được kiểm riêng sau khi có sweep. Trước nghiệm thu toàn MVP, kiểm riêng hồi quy quyền hủy/đổi đã có, 409 đặt trực tiếp và các ca race, mốc T+60, phản hồi lặp, rollback đổi lịch. Không lấy mục Open hoặc dữ liệu mô phỏng làm bằng chứng đạt production.

## 3. Coding Task được đề xuất — Chọn đúng một task và vì sao?

**Đề xuất T01 — bệnh nhân chưa có lịch tự ghi danh chờ cho bác sĩ và khung giờ mong muốn, ở ranh giới API–lưu trữ.** Task tạo đầu vào hữu ích cho điều phối, có điểm reuse cụ thể từ Day02 và một kết quả dễ quan sát bằng dữ liệu giả. Không phụ thuộc offer, sweep, tranh slot, giao dịch đổi lịch, hay kênh báo bác sĩ; phù hợp hơn toàn bộ US-01 hoặc US-04 trong Activity 1 (35 phút). Không loại nhóm muốn đổi lịch khỏi MVP: nhóm đó cùng UI ghi danh thuộc T02, không phải điều kiện từ chối ở T01.

**Điểm demo đề xuất, không phải AC đã duyệt:** Với bệnh nhân đăng nhập chưa có lịch và bác sĩ/khung giờ dùng cho demo, khi tự ghi danh thì quan sát được mục `waiting` thuộc chính bệnh nhân, gắn đúng bác sĩ/khung giờ; không tạo hay đổi lịch. Không đặt AC ID mới, không chốt payload, quy tắc dữ liệu thiếu/sai, chính sách trùng mục, lưu giữ/audit hay mã lỗi. Không tuyên bố hoàn thành US-01. **Phương án dự phòng, không được chọn:** nếu không thể xác nhận contract/fixture tối thiểu cho T01, Human có thể cân nhắc slice đọc staff của T10 với dữ liệu giả và trường hiển thị được duyệt; AC-05-01/03 đã có nhưng Q11 vẫn là điều kiện. Không tự đổi task.

## Human Checkpoint — Đã chọn T01

- [x] Human chọn **T01** cho workshop: lát cắt ghi danh bệnh nhân chưa có lịch, ranh giới API–lưu trữ. Phương án dự phòng không được chọn.
- [ ] Xác nhận dữ liệu giả tối thiểu và tiêu chí quan sát; US-01/02 vẫn thiếu AC riêng đã duyệt. Việc chọn T01 không phê duyệt điểm demo, hợp đồng API, quy tắc mới hoặc các thay đổi khác.
- Các mục Open của Day02 giữ nguyên. Quyết định chọn T01 không phải duyệt triển khai hoặc production.

**Trạng thái:** Đã chốt lựa chọn task Bước 0. Phạm vi bàn giao tiếp theo: chỉ [Development Context Bước 1](01-development-context.md). Không sửa mã hoặc Day03 cũ.
