# WB-3 · Activity 1 · Bước 1 — Development Context

**Task ID:** T01 · **Tên:** Ghi danh bệnh nhân chưa có lịch. **Mục tiêu:** bệnh nhân đã đăng nhập tự ghi danh chờ cho bác sĩ và khung giờ mong muốn, ở ranh giới API–lưu trữ. **Story:** một phần US-01. Human đã chọn task tại [Bước 0](00-task-plan.md) và duyệt Development Context cùng điểm quan sát demo T01; không duyệt hợp đồng API hoặc AC chung cho US-01. “Chưa có lịch” là phạm vi demo, không phải điều kiện từ chối người đã có lịch. Không gồm UI ghi danh, rút mục, offer, đặt/đổi lịch, sweep hay thao tác staff.

**Căn cứ:** WB-3 tr. 6–8, dòng trích 222–312, cho yêu cầu Bước 1; [Day02](../../Day02/README.md) cho baseline đã duyệt, cụ thể [US](../../Day02/activity1-requirements/03-UserStories.md), [BR/Q](../../Day02/activity1-requirements/02-BusinessRules.md), [AC](../../Day02/activity1-requirements/04-AcceptanceCriteria.md), [Blueprint M0](../../Day02/activity2-architecture/04-ArchitectureBlueprint.md), [bàn giao](../../Day02/activity2-architecture/06-DesignContext.md). Mã dưới đây là **quan sát tĩnh checkout**, không phải contract, bằng chứng runtime hoặc tài liệu Day03 cũ. “Ứng viên reuse” không phải quyết định sửa mã.

## 1. Requirement, User Story và Acceptance Criteria

- **US-01/Q02–Q03 — trực tiếp:** bệnh nhân tự ghi danh cho bác sĩ/khung giờ mong muốn. Dùng nhánh chưa có lịch đã chọn làm ranh giới; giữ nhánh muốn đổi lịch cho T02, không bổ sung kiểm tra cấm người có lịch.
- **Thiếu AC quan sát được đã duyệt:** Day02 chỉ có AC riêng cho US-03–05. Blueprint M0 chỉ ra mục `waiting`, không phải AC. Nhãn `AC-01.1` và các nhãn tương tự trong `tests/waitlist.test.js` chỉ là tên test checkout. Không nhập mã AC hoặc kết quả pass/fail từ đó. Human cần chọn quan sát nào đủ chứng minh ghi danh, gồm quyền sở hữu và không biến ghi danh thành đặt lịch (mục 9).

## 2. Business Rules cần giữ

- **Tự ghi danh, đúng người — Q02, BR role patient/staff:** dùng danh tính bệnh nhân do auth server xác định. Staff không ghi danh thay trong T01; không thêm role. Q02 chốt ý nghĩa nghiệp vụ, không chốt tên trường nhận/trả, lỗi hoặc cách xử lý trường danh tính dư.
- **Bác sĩ và khung giờ mong muốn — US-01/Q03, Blueprint M0:** ghi lại nhu cầu; không chạy thuật toán chọn slot, kiểm trùng lịch để xét offer, hoặc buộc có slot `available` trước khi ghi danh. Các ràng buộc đặt/giải phóng slot thuộc nghiệp vụ lịch, không chuyển thành điều kiện ghi danh.
- **Không sửa lịch/slot — US-01/M0 và BR đặt/hủy:** dùng đường ghi mục chờ, không gọi booking/cancel. Không mở rộng sang giữ chỗ hoặc công bố offer. Q11 vẫn mở về trường dữ liệu, validate, lưu giữ/audit.

## 3. Module, màn hình và UI component

- **Trực tiếp:** module waitlist backend, auth middleware, danh mục bác sĩ và PostgreSQL. Dùng các ranh giới hiện có theo M0 và kiến trúc A workshop.
- **Gián tiếp, không đổi UI:** `public/js/views/login.js` hiện gọi demo login; `public/js/views/patient.js` tra bác sĩ, slot và lịch của tôi. Chỉ dùng làm ngữ cảnh cho actor và dữ liệu demo; màn/form ghi danh, điều hướng và staff UI không thuộc T01 (phạm vi Bước 0).

## 4. Service, API và utility

- **Ghi trực tiếp:** `POST /api/waitlist` checkout gọi `registerWaitlist`, `doctorExists` và `createEntry`. Ưu tiên đánh giá reuse đường này theo M0; chưa có căn cứ cho endpoint mới hoặc cam kết giữ nguyên toàn bộ hành vi checkout.
- **Danh tính:** `GET /api/demo-users`, `POST /api/demo-login`, `GET /api/me`; `demoAuth` đọc `X-Demo-User-Id`, tra user qua `authService`, `requireRole("patient")` chặn role khác. Route lấy `req.user.patientId`, không lấy owner từ body. Reuse cơ chế demo theo Q02 và BR role; không nâng thành bảo đảm xác thực production.
- **Tham chiếu/quan sát:** `GET /api/doctors` lấy bác sĩ fixture; `GET /api/my-appointments` có thể xác nhận fixture chưa có lịch hoặc không đổi lịch; `GET /api/my-waitlist` hiện chỉ đọc theo `patientId`, ứng viên quan sát bổ sung nếu Human chọn. Không đổi các API đọc này. API slot và API đặt/hủy/xác nhận chỉ để đối chiếu ranh giới BR, không là dependency khi ghi danh.
- **Utility:** `required`/`toInt` trong `src/utils/validate.js`, parser cục bộ của `waitlistService.js`, `httpError` trong `src/errors.js`, `query` trong `src/db/pool.js`; reuse theo quy ước checkout nếu phù hợp quyết định Q11. Hành vi validate và mã lỗi hiện có không phải yêu cầu mới.

## 5. Entity, DTO và trạng thái

- **Nguồn owner:** `users.patient_id` liên kết `patients.id`; owner của mục là `patient_id`, không phải ID tài khoản `users.id`. Route gửi patient ID do server resolve; FK bảo vệ tham chiếu, không thay kiểm role. Dùng theo Q02 và BR role.
- **Dữ liệu mục chờ:** `waitlist_entries` hiện có `id`, `patient_id`, `doctor_id`, `date`, `from_time`, `to_time`, `status`, `created_at`; `date`/hai giờ là `NOT NULL`, DB yêu cầu `from_time < to_time`, FK tới patient/doctor. `createEntry` ghi `waiting`; các trạng thái còn lại không dùng trong T01. Ưu tiên dữ liệu sẵn có cho M0, không mặc định đổi schema. `appointments`, `slots`, `waitlist_offers` không phải đích ghi.
- **DTO checkout, không phải contract:** route tách `doctorId`, `date`, `fromTime`, `toTime`; thành công hiện trả HTTP 201 với `data` chứa entry. Repository đọc lại các trường gồm `id`, `patientId`, `doctorId`, `date`, `fromTime`, `toTime`, `status`, cùng thông tin bác sĩ/chuyên khoa/phòng và thời điểm tạo. Không thấy DTO/schema riêng được phê duyệt cho T01. Ngày là một ngày lịch, không phải timestamp; parser giờ nhận giây tùy chọn nhưng projection trả đến phút. Cần Human xác nhận ngày, độ chính xác cần quan sát và phạm vi response; đừng suy ra timezone, chính sách ngày quá khứ/tương lai hay contract lỗi (Q11).

## 6. File hiện có cần xem xét

- `server.js:16–44`, `src/routes/waitlist.routes.js:8–30`: JSON/mount `/api`, route ghi và đọc theo owner, chuyển lỗi qua middleware. **Trực tiếp, reuse ứng viên** (M0/Q02); không thêm route trùng.
- `src/middleware/demoAuth.js`, `src/middleware/requireRole.js`, `src/services/authService.js:31–45`, `src/routes/auth.routes.js`: truy nguồn danh tính và role. **Reuse**, không đổi auth (Q02/BR).
- `src/services/waitlistService.js:9–102`, `src/repositories/waitlistRepository.js:3–85`, `src/db/migrate.js:53–68`: validate, ghi, đọc lại và ràng buộc DB. **Trực tiếp**, chưa chốt thay đổi (M0/Q11). `src/routes/doctors.routes.js:19–30`, `src/routes/appointments.routes.js:8–28` là tham chiếu fixture/ràng buộc, không đổi.
- `src/db/seed.js:21–38,96–104`, `tests/waitlist.test.js:33–96`: nguồn fixture và hành vi test checkout; dùng để phát hiện sai khác, **không** nhận tên test làm AC hoặc chạy reset trên DB dùng chung (phạm vi demo, Q11).
- `src/repositories/waitlistRepository.js:166–169`, `src/services/appointmentService.js:71–73`: matcher đọc cùng ngày và cửa sổ giờ; hủy lịch có điểm gọi tạo offer. **Chỉ rà xung đột**, không đổi matcher hoặc hủy (Q03, Blueprint M0–M2); đổi ý nghĩa `date`/giờ sẽ ảnh hưởng luồng sau T01.

## 7. Coding conventions và technical constraints

- **Checkout:** backend CommonJS/async, Express route → service → repository, PostgreSQL `pg` và SQL tham số hóa; lỗi dùng `next(error)`/`statusCode`, không tạo format riêng; route guard ở server, không giao quyền cho UI. Dùng làm quy ước reuse phù hợp M0/kiến trúc A, không coi format đang chạy là contract được duyệt.
- **Chuẩn repo:** `package.json` khai báo Express/pg, ESLint và `node:test`; `.eslintrc.json` dùng ES2022, `eslint:recommended`, dấu chấm phẩy, cấm biến không dùng và tên chưa định nghĩa. Không thấy chuẩn riêng cho DTO/response US-01 trong tài liệu được dùng.
- **Giới hạn:** giữ tương thích auth, danh mục và lịch; dữ liệu giả trên môi trường demo cô lập nếu Human duyệt. Không thêm worker/broker, dependency mới hoặc ngưỡng production. Căn cứ: lựa chọn A, scope T01, Q11; không chạy ứng dụng, test hoặc migration ở bước này.

## 8. Dependencies và technical risks

- **Phụ thuộc trực tiếp:** Express mount/auth, patient seed có liên kết, bác sĩ tồn tại, schema waitlist trên DB demo. Không phụ thuộc task mới. Checkout có route nhưng DB đang chạy/cấu hình chưa được xác minh; `create table if not exists` không chứng minh schema DB đã đồng nhất. Căn cứ M0 và `server.js`/migration.
- **Fixture xung đột:** test checkout `AC-01.1` dùng `PATIENT_2` (user 3 → patient 2) đã có lịch `confirmed` theo seed. Không dùng ca này chứng minh T01. User 4 → patient 3 không có lịch trong seed tĩnh, nhưng phải xác nhận trạng thái DB demo; reset trong test có truncate cascade. Không chạy reset ở bước này.
- **Owner/date/response:** nhầm user ID với patient ID làm sai chủ sở hữu; khung giờ không ngày không khớp schema và matcher; giây có thể không hiện khi đọc lại; projection trả nhiều hơn dữ liệu demo tối thiểu. Checkout bắt buộc ngày, kiểm định dạng/thứ tự và bác sĩ tồn tại; không kiểm ngày quá khứ hay mục trùng tại điểm ghi đã rà. Chỉ ghi nhận khác biệt với khoảng trống Q11; không coi thiếu kiểm là yêu cầu sửa hoặc chấp thuận hành vi.

## 9. Cần Human xác nhận trước khi coding

1. **AC quan sát:** Có duyệt cho demo một lần ghi danh thành công, kiểm bản ghi `waiting` thuộc patient đã đăng nhập, đúng bác sĩ/ngày/khung giờ, không tạo/đổi lịch hay offer không? **Khuyến nghị:** quan sát response hiện có và đọc bản ghi trong DB demo; dùng `GET /api/my-waitlist` làm lựa chọn bổ sung nếu cần quan sát qua API, không mở rộng task sang API đọc. Chốt có cần một quan sát staff bị chặn không. Chưa có AC ID, status HTTP bắt buộc hoặc pass/fail được duyệt.
2. **Payload/ngày:** Với demo, có được dùng đầu vào tương thích checkout cho **một ngày lịch giả**, một bác sĩ seed và khung giờ chính xác đến phút không? **Khuyến nghị:** chọn một ngày cụ thể và dữ liệu hợp lệ, không suy ra mặc định ngày, timezone, nhiều ngày, biên ngày quá khứ/tương lai hay format công khai. Nếu yêu cầu không có ngày hoặc nhiều ngày, giữ là blocker tương thích vì schema/matcher đang dùng một ngày; không tự sửa.
3. **Ownership:** Có xác nhận fixture lấy owner từ `req.user.patientId` qua demo auth, kiểm ID mục bằng patient ID chứ không phải user ID, và không truyền owner trong body demo không? **Khuyến nghị:** dùng user 4 → patient 3 sau khi xác minh DB cô lập không có lịch. Nếu cần kiểm trường owner gửi thêm, Human xác nhận chỉ kiểm không thể ghi cho người khác hay còn cần chốt bỏ qua/từ chối; chưa chọn hành vi hoặc mã lỗi.
4. **Phạm vi dữ liệu/ngoại lệ (Q11):** Có duyệt chỉ quan sát ID mục, owner giả, bác sĩ/ngày/khung giờ và trạng thái; không cam kết trường response bổ sung, dữ liệu thiếu/sai, trùng mục, retention/audit hay mã lỗi không? **Khuyến nghị:** demo một lượt với fixture sạch; nếu cần chấm ngoại lệ hoặc coi payload là contract, yêu cầu Human chốt riêng, không nâng hành vi checkout thành rule.

## Human Checkpoint

**Human đã duyệt Bước 1 và điểm demo T01:** Một bệnh nhân demo đã đăng nhập và chưa có lịch tự ghi danh; quan sát mục `waiting` thuộc chính bệnh nhân đó, đúng bác sĩ, ngày và khung giờ demo, không tạo/đổi lịch hoặc tạo offer. Chỉ áp dụng cho lát cắt API–lưu trữ. Mục 9 lưu câu hỏi và lựa chọn lúc soạn; các chi tiết ngoài điểm demo không được coi là đã chốt. Không phê duyệt AC chung US-01, hợp đồng API mới hoặc quy tắc mới. Xem [Coding Log Bước 2](02-coding-log.md) cho kết quả đối chiếu mã; chưa kiểm chứng runtime.
