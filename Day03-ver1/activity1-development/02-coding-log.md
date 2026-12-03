# WB-3 · Activity 1 · Bước 2 — Coding Log

## Tóm tắt trước khi sửa

- **Task:** T01 — bệnh nhân chưa có lịch tự ghi danh cho bác sĩ và khung giờ mong muốn; chỉ API–lưu trữ. Căn cứ: [Development Context](01-development-context.md) đã được Human duyệt cùng điểm demo; WB-3 tr. 8–9, dòng 315–355.
- **Dự kiến reuse:** Express mount, auth/role patient, route `POST /api/waitlist`, `registerWaitlist`, repository và schema `waitlist_entries`; đọc lại qua response/DB demo, không đổi API đọc. Không sửa mã nếu luồng hiện tại đủ.
- **Quy tắc cần giữ:** US-01/Q02–Q03 và Blueprint M0: tự ghi danh, owner từ danh tính server, đúng bác sĩ và khung giờ, trạng thái `waiting`; không tạo/đổi lịch hoặc offer. Chưa có lịch là điều kiện fixture, không phải quy tắc cấm ghi danh.
- **Giả định/giới hạn demo:** dữ liệu giả, một ngày lịch và giờ đến phút, tài khoản patient có liên kết hồ sơ và chưa có lịch. Chưa xác minh fixture/DB runtime; không chốt chính sách dữ liệu, ngày, trùng mục hoặc lỗi. Không dùng Day03 cũ làm đầu vào.

## Kết quả đối chiếu — reuse, không sinh mã

| Thành phần hiện có | Hành vi quan sát tĩnh và căn cứ |
|---|---|
| `server.js:16–31` | Gắn Express JSON và router dưới `/api`; route M0 đã có điểm vào. |
| `src/middleware/demoAuth.js:3–9`, `src/middleware/requireRole.js:1–7`, `src/services/authService.js:31–42`, `src/repositories/userRepository.js:3–11` | Danh tính demo được tra phía server; `users.patient_id` ánh xạ thành `patientId`; guard chỉ cho patient. Q02/BR role. |
| `src/routes/waitlist.routes.js:8–22` | Lấy owner từ `req.user.patientId`, không từ body; chuyển bác sĩ/ngày/giờ tới service và trả entry. HTTP 201/`data` là hành vi checkout, không chốt contract. Q02/M0. |
| `src/services/waitlistService.js:59–94` | Chuẩn hóa đầu vào, xác nhận bác sĩ tồn tại và gọi tạo mục chờ. Không gọi booking, cancel hoặc tạo offer; không từ chối người đã có lịch. US-01/Q02–Q03. |
| `src/repositories/waitlistRepository.js:3–30,62–80`, `src/db/pool.js:8–11`, `src/db/migrate.js:57–68` | INSERT tham số hóa chỉ vào `waitlist_entries`, ghi owner/bác sĩ/ngày/giờ và `waiting`, đọc lại theo ID. Schema giữ FK và thứ tự giờ. M0; không ghi `appointments`, `slots` hay `waitlist_offers` trong đường đăng ký. |

**Kết luận:** Luồng checkout đã biểu diễn đầy đủ hành vi T01 được duyệt trên kiểm tra tĩnh. Không cần thêm route, đổi schema, sửa validation hoặc viết lại service. Đây là reuse mã đã tồn tại, **không phải triển khai mới hoặc bằng chứng demo đã chạy**.

## Diff của lượt này

- **Sửa** `Day03-ver1/activity1-development/01-development-context.md`: ghi phê duyệt Human cho context và điểm demo, cập nhật checkpoint.
- **Thêm** `Day03-ver1/activity1-development/02-coding-log.md`: tóm tắt trước sửa, đối chiếu mã, quyết định reuse và checkpoint.
- **Không đổi** production code, migration, config, test, `00-task-plan.md` hoặc Day03 cũ. Các thay đổi Git hiện hữu ở `server.js`, `src/db/migrate.js`, `src/services/appointmentService.js` và file waitlist chưa theo dõi là trạng thái trước lượt này; không nhận là diff của bước này.

## Nội dung còn lại và Human review

- Chưa chạy demo, test, migration hay DB reset. Cần xác nhận môi trường cô lập, schema thực tế và fixture không có lịch trước khi kiểm chứng runtime. Điểm demo được duyệt không thành AC chung cho US-01; scope còn lại (UI, ghi danh khi muốn đổi, withdrawal, offer, booking) không thuộc T01.
- **Human đã duyệt reuse ở Bước 2** và cho phép Bước 3 kiểm thử đơn vị cho luồng đăng ký bình thường của T01. Phê duyệt không xác nhận demo hay persistence thực tế đã được kiểm chứng.
