# API Specification — Waitlist & Offers (WB3 Activity 1 · Bước 2)

Tài liệu đặc tả được đối chiếu trực tiếp từ code hiện thực tại `src/routes/waitlist.routes.js`, `src/services/waitlistService.js`, `src/repositories/waitlistRepository.js` và `src/services/appointmentService.js`.

## Quy ước chung
- **Xác thực:** Header `X-Demo-User-Id: <userId>` (qua `demoAuth`). Thiếu / sai định dạng / không tồn tại → `401`.
- **Phân quyền:** Sai vai trò (`requireRole`) → `403 { "error": "Không đủ quyền" }`.
- **Response thành công:** `{ "data": ... }`
- **Response lỗi:** `{ "error": "<Thông báo tiếng Việt>" }`

---

## 1. `POST /api/waitlist` — Đăng ký danh sách chờ
- **Role:** `patient`
- **Request Body:**
  ```json
  {
    "doctorId": 1,
    "date": "2026-12-10",
    "fromTime": "09:00",
    "toTime": "11:00"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "data": {
      "id": 1,
      "patientId": 1,
      "doctorId": 1,
      "doctorName": "BS. Phạm Mạnh Hùng",
      "specialization": "Tim mạch",
      "room": "A-201",
      "date": "2026-12-10",
      "fromTime": "09:00",
      "toTime": "11:00",
      "status": "waiting",
      "createdAt": "2026-12-02 19:50"
    }
  }
  ```
- **Mã lỗi:**
  - `400`: Thiếu `doctorId`/`date`/`fromTime`/`toTime` (`"Thiếu <field>"`), `doctorId` không hợp lệ (`"doctorId không hợp lệ"`), `date` không đúng `YYYY-MM-DD` (`"date không hợp lệ"`), `fromTime`/`toTime` sai định dạng (`"fromTime không hợp lệ"` / `"toTime không hợp lệ"`), hoặc `fromTime >= toTime` (`"Khung giờ chờ không hợp lệ"`).
  - `403`: Vai trò không phải `patient` (`"Không đủ quyền"`).
  - `404`: Bác sĩ không tồn tại (`"Không tìm thấy bác sĩ"`).

---

## 2. `GET /api/my-waitlist` — Xem danh sách chờ của bệnh nhân
- **Role:** `patient`
- **Request:** Không có body/query.
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "id": 1,
        "patientId": 1,
        "doctorId": 1,
        "doctorName": "BS. Phạm Mạnh Hùng",
        "specialization": "Tim mạch",
        "room": "A-201",
        "date": "2026-12-10",
        "fromTime": "09:00",
        "toTime": "11:00",
        "status": "waiting",
        "createdAt": "2026-12-02 19:50"
      }
    ]
  }
  ```
- **Mã lỗi:**
  - `403`: Vai trò không phải `patient` (`"Không đủ quyền"`).

---

## 3. `GET /api/waitlist` — Nhân viên xem danh sách chờ
- **Role:** `staff`
- **Query Parameters (tùy chọn):**
  - `doctorId` (số nguyên dương)
  - `date` (`YYYY-MM-DD`)
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "id": 1,
        "patientId": 2,
        "patientName": "Trần Hà Linh",
        "patientPhone": "0901 000 002",
        "doctorId": 1,
        "doctorName": "BS. Phạm Mạnh Hùng",
        "specialization": "Tim mạch",
        "room": "A-201",
        "date": "2026-12-02",
        "fromTime": "08:00",
        "toTime": "10:00",
        "status": "waiting",
        "createdAt": "2026-12-02 19:50"
      }
    ]
  }
  ```
- **Mã lỗi:**
  - `400`: `doctorId` không hợp lệ hoặc `date` không đúng `YYYY-MM-DD`.
  - `403`: Vai trò không phải `staff` (`"Không đủ quyền"`).

---

## 4. `GET /api/my-offers` — Xem lời mời còn hiệu lực của bệnh nhân
- **Role:** `patient`
- **Điều kiện lọc:** Chỉ trả về lời mời thuộc `req.user.patientId` có `status = 'pending'` và `expires_at > now()`.
- **Response `200 OK`:**
  ```json
  {
    "data": [
      {
        "id": 1,
        "entryId": 1,
        "slotId": 2,
        "patientId": 2,
        "status": "pending",
        "offeredAt": "2026-12-02T12:50:00.000Z",
        "expiresAt": "2026-12-02T13:20:00.000Z",
        "respondedAt": null,
        "appointmentId": null,
        "doctorId": 1,
        "doctorName": "BS. Phạm Mạnh Hùng",
        "specialization": "Tim mạch",
        "room": "A-201",
        "date": "2026-12-02",
        "startTime": "08:30",
        "endTime": "09:00",
        "slotStatus": "available"
      }
    ]
  }
  ```
- **Mã lỗi:**
  - `403`: Vai trò không phải `patient` (`"Không đủ quyền"`).

---

## 5. `POST /api/offers/:id/respond` — Phản hồi lời mời
- **Role:** `patient` (chỉ chủ sở hữu offer mới có quyền phản hồi).
- **Path Param:** `id` — ID lời mời (`waitlist_offers.id`).
- **Request Body:**
  ```json
  {
    "action": "accept"
  }
  ```
  (hoặc `"decline"`).
- **Response `200 OK` (`action = "accept"`):**
  ```json
  {
    "data": {
      "id": 1,
      "entryId": 1,
      "slotId": 2,
      "patientId": 2,
      "status": "accepted",
      "offeredAt": "2026-12-02T12:50:00.000Z",
      "expiresAt": "2026-12-02T13:20:00.000Z",
      "respondedAt": "2026-12-02T12:52:00.000Z",
      "appointmentId": 3,
      "doctorId": 1,
      "doctorName": "BS. Phạm Mạnh Hùng",
      "specialization": "Tim mạch",
      "room": "A-201",
      "date": "2026-12-02",
      "startTime": "08:30",
      "endTime": "09:00",
      "slotStatus": "booked",
      "appointment": {
        "id": 3,
        "patientId": 2,
        "patientName": "Trần Hà Linh",
        "patientPhone": "0901 000 002",
        "slotId": 2,
        "status": "booked",
        "type": "in_person",
        "createdAt": "2026-12-02 19:52",
        "doctorId": 1,
        "doctorName": "BS. Phạm Mạnh Hùng",
        "specialization": "Tim mạch",
        "room": "A-201",
        "date": "2026-12-02",
        "startTime": "08:30",
        "endTime": "09:00"
      }
    }
  }
  ```
- **Response `200 OK` (`action = "decline"`):**
  ```json
  {
    "data": {
      "id": 1,
      "entryId": 1,
      "slotId": 2,
      "patientId": 2,
      "status": "declined",
      "offeredAt": "2026-12-02T12:50:00.000Z",
      "expiresAt": "2026-12-02T13:20:00.000Z",
      "respondedAt": "2026-12-02T12:52:00.000Z",
      "appointmentId": null,
      "doctorId": 1,
      "doctorName": "BS. Phạm Mạnh Hùng",
      "specialization": "Tim mạch",
      "room": "A-201",
      "date": "2026-12-02",
      "startTime": "08:30",
      "endTime": "09:00",
      "slotStatus": "available"
    }
  }
  ```
- **Mã lỗi:**
  - `400`: Thiếu `action` (`"Thiếu action"`), hoặc `action` khác `"accept"`/`"decline"` (`"Hành động không hợp lệ"`).
  - `403`: Vai trò không phải `patient` hoặc offer thuộc bệnh nhân khác (`"Không đủ quyền"`).
  - `404`: Offer không tồn tại hoặc `id` không hợp lệ (`"Không tìm thấy lời mời"`).
  - `409`:
    - Offer không còn `pending` (`"Lời mời không còn ở trạng thái chờ phản hồi"`).
    - Offer quá hạn `expires_at <= now()` (`"Lời mời đã hết hạn"`; đồng thời cập nhật `expired`, trả entry về `waiting`, mời ứng viên kế tiếp).
    - Slot không còn `available` (`"Khung giờ không còn khả dụng"`; cập nhật offer `failed`, trả entry về `waiting`).
    - Bệnh nhân đã có lịch hoạt động trùng giờ (`"Bạn đã có lịch hẹn trùng giờ"`; cập nhật offer `failed`, trả entry về `waiting`, mời ứng viên kế tiếp).

---

## 6. Tác dụng phụ trên Endpoint hiện có: `POST /api/appointments/:id/cancel`
- **Hợp đồng HTTP & mã lỗi:** Giữ nguyên (`200 { data: appointment }` với `status = "cancelled"`; lỗi `403`, `404`, `409` không đổi).
- **Hành vi mới:** Khi `req.user.role === "patient"` huỷ thành công lịch hẹn của mình, trong **cùng transaction**, hệ thống tìm ứng viên `waiting` đầu tiên theo FIFO (cùng bác sĩ, cùng ngày, `fromTime <= slot.startTime < toTime`, không trùng giờ lịch đang hoạt động, chưa từng nhận offer cho slot này) và tạo `waitlist_offers(status='pending')` với hạn `WAITLIST_OFFER_MINUTES` phút (mặc định 30). Khi `req.user.role === "staff"` huỷ, không tạo lời mời.
