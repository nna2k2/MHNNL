# WB-3 · Activity 1 · Bước 3 — Unit Test Report

Nguồn mẫu: WB-3_4.pdf, offset 355–400. Human đã duyệt Bước 2 trong [02-coding-log.md](02-coding-log.md). Test: [03-t10a-workshop.test.js](03-t10a-workshop.test.js), dùng [02-t10a-workshop.js](02-t10a-workshop.js) làm source chính thức.

## Scenario, BR/AC, kỳ vọng và mock

1. **Staff đã xác thực đọc fixture.** Căn cứ: `D02:Q05`, `D02:US-05` (quyền đọc); ca đối chứng cho `D02:AC-05-03`, không xác nhận AC-05-01 đầy đủ. Kỳ vọng: `200`, nhận đúng fixture, tầng đọc gọi một lần. Mock: tầng đọc trả fixture giả và đếm lượt gọi. **Pass.**
2. **Patient đã xác thực bị chặn trước tầng đọc.** Căn cứ: `D02:AC-05-03`, `D02:Q05` và BR hiện hành về vai trò. Kỳ vọng: `403`, không có `data`, không gọi tầng đọc. Mock: cùng loại tầng đọc giả. **Pass.**
3. **Request chưa xác thực (thiếu header danh tính) bị chặn.** Căn cứ: precondition xác thực của T10a và hành vi auth fixture hiện có, không phải AC mới. Kỳ vọng: `401`, không có `data`, không gọi tầng đọc. Mock: cùng loại tầng đọc giả. **Pass.**

## Coverage, gaps và giới hạn

- Kiểm hành vi tại biên HTTP với Express và middleware auth/role thật, nguồn danh tính giả có sẵn trong app workshop, tầng đọc được thay bằng stub/spy. Mỗi ca dùng app riêng trên loopback và đóng listener sau test. Không DB, UI, server chính hay dữ liệu thật.
- Chỉ xác nhận lát cắt T10a; chưa kiểm AC-05-01/02 với dữ liệu thật, auth production, ID sai/không tồn tại, lỗi tầng đọc hoặc suite hồi quy. Không chốt route/payload nghiệp vụ hoặc Q11. Day02 là căn cứ riêng cho workshop, không tương đương Frozen WB-3.

## Kết quả chạy thật

Chạy từ repo: `node --test Day03_ver2/activity1-development/03-t10a-workshop.test.js`. Exit `0`; **3 test, 3 pass, 0 fail, 0 skipped, 0 cancelled**.

## Human checkpoint

Bước 3 hoàn tất; chờ Human duyệt độ bao phủ và giới hạn trước khi chuyển Bước 4. Chưa Code Review, chưa Activity 2.
