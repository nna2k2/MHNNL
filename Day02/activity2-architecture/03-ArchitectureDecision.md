# Activity 2 — Bước 3: Architecture Evaluation and Decision

Căn cứ: WB-2 tr. 16–17, [Impact Analysis](01-ImpactAnalysis.md) và [Architecture Alternatives](02-ArchitectureAlternatives.md) đã duyệt; [Business Rules](../activity1-requirements/02-BusinessRules.md), [Acceptance Criteria](../activity1-requirements/04-AcceptanceCriteria.md), [Prioritized Backlog](../activity1-requirements/06-PrioritizedBacklog.md). Đánh giá cho MVP workshop, không phải đánh giá khả năng phát hành production. Chưa có benchmark/runtime hoặc xác nhận năng lực đội ngũ. Checkout tại HEAD `dd5a8b8` có mã waitlist chưa được Git theo dõi; không coi bằng chứng mã tĩnh là AC đạt.

## Trade-off Matrix

A = Điều phối đồng bộ trong MedBook; B = Worker nhận sự kiện bền; C = Đối soát định kỳ theo trạng thái. Thang điểm: 1 = rất bất lợi; 2 = bất lợi; 3 = trung bình/chưa đủ căn cứ phân biệt; 4 = thuận lợi; 5 = thuận lợi nhất trong bối cảnh này. Tổng trên 5 = tổng (trọng số × điểm) / 100. Điểm cao ở chi phí nghĩa là chi phí thấp hơn. Độ đơn giản là số phần cần xây; chi phí vận hành là phần phải duy trì; thời gian là khả năng demo đúng hạn, không phải số ngày cam kết.

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
|---|---:|---:|---:|---:|
| Phù hợp kiến trúc hiện tại | 20% | 5 | 3 | 4 |
| Độ đơn giản triển khai | 12% | 5 | 2 | 3 |
| Khả năng bảo trì | 8% | 4 | 4 | 3 |
| Khả năng mở rộng | 8% | 3 | 5 | 3 |
| Độ tin cậy | 18% | 3 | 5 | 3 |
| Security & Privacy | 8% | 4 | 3 | 4 |
| Chi phí vận hành | 7% | 5 | 2 | 3 |
| Khả năng rollback | 7% | 4 | 2 | 3 |
| Mức độ phù hợp với đội ngũ | 4% | 3 | 3 | 3 |
| Thời gian triển khai | 8% | 5 | 2 | 3 |
| **Tổng điểm** | **100%** | **4,17/5** | **3,26/5** | **3,28/5** |

Kiểm tra tích trọng số × điểm theo thứ tự bảng: A = (100+60+32+24+54+32+35+28+12+40)/100; B = (60+24+32+40+90+24+14+14+12+16)/100; C = (80+36+24+24+54+32+21+21+12+24)/100.

### Căn cứ chấm điểm

- **Phù hợp / đơn giản:** A gần điểm nối `appointmentService.js:71–73` và route đã gắn tại `server.js:28–31`. C có sweep làm điểm bắt đầu (`server.js:53–70`) nhưng quét expiry không phải đối soát tất cả slot. B giữ API nhưng thêm outbox và worker. Cả ba vẫn thiếu phần rút mục chờ, cần đối chiếu UI, và không được suy rằng nhánh phản hồi hiện đã giải phóng lịch cũ (`waitlistService.js:188–315`).
- **Bảo trì / mở rộng:** A ít ranh giới nhưng điều phối nhiều slot làm tăng liên kết với luồng đặt/hủy. B tách điều phối khỏi đường xử lý API, dễ tăng năng lực worker, đổi lại cần giữ thứ tự R-02 và chống xử lý lặp. C giảm số điểm gọi nhưng khó truy vết các lần slot đổi trạng thái giữa hai lượt quét; tải quét chia sẻ PostgreSQL.
- **Độ tin cậy:** B được điểm cao cho tiềm năng lưu công việc cùng giao dịch và xử lý tiếp sau gián đoạn, không phải bảo đảm đã kiểm chứng; cần thử phát lại, thứ tự, lỗi worker. A có rủi ro lỗi/độ trễ điều phối lan sang booking. C có rủi ro bỏ sót chuyển trạng thái nếu dữ liệu không đủ. Với mọi phương án, AC-04-10/11/12/13 yêu cầu hiệu lực tại T+60 và khi slot bị đặt, không giao dịch mới khi phản hồi lặp và bảo toàn lịch cũ khi lỗi. Không được trì hoãn booking hợp lệ hay việc kiểm hiệu lực đến lượt worker/sweep.
- **Security & Privacy:** Cả ba giữ phân quyền patient/staff và chủ sở hữu offer (AC-03-06, AC-04-08, AC-05-03). B thêm bề mặt truy cập và dữ liệu outbox; A/C ít lớp trung gian hơn, không được coi là đã đạt Q11. Cần đối chiếu dữ liệu, quyền staff, retention/audit trước production.
- **Chi phí / rollback / thời gian / đội ngũ:** A ít phần vận hành và gần code hiện có nhất; rollback vẫn phải xử lý offer và dữ liệu tồn. B cần vận hành và dừng/khôi phục worker, xử lý việc còn tồn; C cần quản lý lịch quét và tiến độ khi rollback. Hai phương án có thể đổi thứ hạng nếu đã có hạ tầng hoặc năng lực vận hành phù hợp; chưa có bằng chứng nên chấm đội ngũ 3 đồng đều.

## Recommendation và rationale

**AI khuyến nghị A cho MVP workshop, có điều kiện.** A tận dụng trực tiếp luồng hủy, route/service/repository đang có, giữ ba nguồn với hai nguồn mô phỏng (R-01) và giảm phần vận hành mới. Điểm đánh đổi là tải và phạm vi lỗi trên luồng đặt/hủy. Trước khi Human chọn, cần kiểm tra bằng tình huống nhiều slot/ứng viên theo R-02, slot vừa được đặt và phản hồi lặp, lỗi khi đổi lịch theo R-03. Chưa chứng minh được các invariant thì điểm cao không đủ để duyệt.

Nếu yêu cầu tách lỗi khỏi API và xử lý tiếp sau gián đoạn chi phối, xem lại B. Nếu không thể đấu nối đáng tin cậy đủ nguồn nhưng dữ liệu ghi nhận đợt đầy đủ và chấp nhận độ trễ quét, xem lại C. Chênh B–C chỉ 0,02 điểm; không coi là phân biệt chắc chắn.

### Giả định / Cần xác nhận

- Mục tiêu chấm là demo workshop với dữ liệu giả, không có cam kết tải, độ trễ hoặc phục hồi production. Xác nhận năng lực đội ngũ, ngân sách, mức tác động lên đặt/hủy và cách rollback với dữ liệu đang hoạt động.
- Q07/R-03: mốc kỹ thuật tương ứng khi offer xuất hiện trong MedBook và độ trễ xét tiếp. R-02: dữ liệu thứ tự ghi nhận slot và nhận diện cùng đợt; Q02/R-04: rút khi còn offer; không suy quy tắc mới từ thiết kế.
- Q08–Q12: hiển thị/hợp đồng lỗi, kênh báo bác sĩ, ngoại lệ, phạm vi dữ liệu, audit và chỉ số vận hành/tác động. Hai nguồn mô phỏng chưa chứng minh tích hợp thật.

## Phản biện reviewer độc lập — WB-2 tr. 17

Phạm vi: đối chiếu ba tài liệu quyết định, phương án và phân tích tác động. Kiểm tra tài liệu, không xác nhận runtime, năng lực nhóm hay độ sẵn sàng production.

### Phép tính và giả định chấm điểm

- Tổng trọng số đúng 100%; kiểm lại tích và tổng: A = 417/100 = **4,17**; B = 326/100 = **3,26**; C = 328/100 = **3,28**. A hơn B 0,91 và hơn C 0,89; C hơn B 0,02. Với trọng số giữ nguyên, chỉ cần B tăng 1 điểm ở tiêu chí 4% là lên 3,30 và vượt C; đây là kiểm tra độ nhạy, không phải đề nghị nâng điểm.
- A hưởng lợi từ các tiêu chí có phần trùng nhau: phù hợp, đơn giản và thời gian chiếm 40%, đều chấm A = 5 dựa một phần vào cùng căn cứ reuse; chi phí vận hành có thể trùng thêm nếu chưa tách chi phí xây với chi phí chạy. Human nên xác nhận có chủ đích ưu tiên demo đến mức này và yêu cầu bằng chứng riêng cho từng điểm. Mã chưa được Git theo dõi, thiếu UI/rút/đổi lịch đã kiểm chứng: không suy từ ít thành phần sang chắc chắn kịp hạn.
- B = 5 về tin cậy và mở rộng là tiềm năng, chưa có đo đạc; PostgreSQL và yêu cầu giữ thứ tự có thể giới hạn lợi ích tăng worker. C = 3 về tin cậy phụ thuộc khả năng nhận diện đợt; thiếu dữ liệu bắt buộc là vấn đề khả thi, không chỉ là điểm thấp. A/C = 4 về Security & Privacy không được suy từ ít thành phần; cần kiểm phạm vi quyền staff và dữ liệu hiển thị/lưu giữ cho cả ba. Điểm đội ngũ 3 là chưa biết, không chứng minh năng lực ngang nhau. Tách điều kiện bắt buộc khỏi điểm ưu tiên: điểm tổng không bù cho vi phạm BR/AC Must.

### Rủi ro cần bổ sung và bằng chứng trước khi chọn

- **A — lỗi tại ranh giới commit:** Nếu điều phối trong cùng giao dịch, lỗi hoặc tranh chấp khóa có thể kéo dài/hủy thao tác nghiệp vụ; nếu gọi sau commit, lỗi hoặc crash có thể để slot đã mở mà mất lượt xét. Cần xác định ranh giới và cách phục hồi; kiểm thử lỗi ở cả hai phía commit, đo p95 đặt/hủy với nhiều slot/ứng viên so với baseline có cùng tải.
- **B/C — phục hồi và chạy nhiều bản:** Kiểm B khi worker dừng sau khi đã tạo offer nhưng trước khi đánh dấu hoàn tất, công việc đến lệch hoặc lỗi lặp làm nghẽn hàng chờ; kiểm C khi slot mở–đóng–mở giữa hai lần quét, tiến độ đã lưu bị gián đoạn hoặc hai bộ quét chạy đồng thời. Đo độ trễ từ khi slot đủ điều kiện đến khi offer xuất hiện và từ khi offer hết hiệu lực đến khi xét tiếp; tách hai chỉ số này khỏi mốc hết hiệu lực T+60.
- **Chung — tranh chấp và rollback:** Kiểm đặt trực tiếp đồng thời với chấp nhận offer, hai slot cạnh tranh cùng bệnh nhân, rút đồng thời với chấp nhận/hết hạn, và lỗi giữa thao tác tạo lịch mới và giải phóng lịch cũ. Kiểm cả API đọc và API phản hồi ở biên T+60/khi slot bị đặt; không đợi job nền để mất hiệu lực. Diễn tập tắt tính năng khi còn offer hợp lệ/công việc tồn, xác định cách ứng xử với phản hồi đang gửi và giữ nguyên lịch đã đặt. Bổ sung tiêu chí nghiệm thu US-01/02 và kiểm quyền staff/owner; không coi demo với dữ liệu giả là kiểm chứng production.

### Khi B hoặc C phù hợp hơn

- **B** đáng xem lại nếu lỗi hoặc tải điều phối không được làm chậm/hỏng đặt–hủy, phải phục hồi công việc sau gián đoạn, và nguồn có thể ghi outbox cùng giao dịch. Điều kiện: có người vận hành worker, kiểm chứng được phát lại/thứ tự R-02, giám sát tồn đọng và chấp nhận độ trễ đến khi offer xuất hiện. Không chuyển bất đồng bộ việc đặt/đổi lịch hoặc kiểm hiệu lực offer.
- **C** đáng xem lại nếu khó đấu nối từng nguồn nhưng mọi nguồn để lại dữ liệu đủ bền để nhận diện đợt và thứ tự, tải quét nằm trong ngân sách DB, và Human chấp nhận độ trễ quét kể cả khi phục hồi. Snapshot chỉ cho biết trạng thái hiện tại không đủ nếu có thể bỏ sót đợt cần xử lý; không dùng lượt quét để quyết định offer còn hiệu lực khi bệnh nhân phản hồi.

### Câu hỏi cho Human

1. Mốc demo, nhân lực, năng lực worker/đối soát hiện có là gì? Nhóm có chủ đích dành 40% cho phù hợp/đơn giản/thời gian? Bằng chứng reuse nào nhóm có thể chạy lại từ checkout tái lập được?
2. Ngưỡng chấp nhận cho p95 đặt/hủy, thời gian từ slot mở đến offer xuất hiện, xét người tiếp và thời gian phục hồi là bao nhiêu? Khi điều phối lỗi, thao tác đặt/hủy có phải tiếp tục không?
3. Đợt bắt đầu/kết thúc khi nào, nguồn nào ghi thứ tự và nhận diện đợt? T là lúc dữ liệu có thể đọc qua MedBook hay một mốc hiển thị khác? Khi rút đang có offer hoặc rollback đang có offer/công việc tồn, xử lý thế nào?
4. Ai chốt AC cho US-01/02, phạm vi dữ liệu staff/audit và kênh thông báo bác sĩ? Kịch bản Must nào phải qua trước quyết định, và ai chịu trách nhiệm xác nhận rủi ro còn lại?

## Architecture Decision


| Nội dung | Quyết định của nhóm |
|---|---|
| Phương án AI đề xuất cao nhất | A — Điều phối đồng bộ trong MedBook (4,17/5) |
| Phương án nhóm lựa chọn | Human chọn A — Điều phối đồng bộ trong MedBook, chỉ cho MVP workshop. |
| Lý do lựa chọn | Tận dụng điểm nối hủy lịch và các module Express/PostgreSQL hiện có; ít thành phần vận hành mới; phù hợp demo ba nguồn với hai nguồn mô phỏng. Đây là rationale ghi theo bối cảnh đánh giá, không phải bằng chứng runtime. |
| Trade-off chấp nhận | Phạm vi lựa chọn workshop: ưu tiên reuse và đơn giản triển khai thay vì tách tải/khôi phục điều phối bằng worker riêng. Điều phối đồng bộ có thể tăng độ trễ và phạm vi lỗi; chưa có phê duyệt ngưỡng hay miễn trừ production. |
| Rủi ro còn lại | Chưa xác nhận độ trễ, lỗi hai phía commit, phục hồi/rollback khi còn offer, tranh chấp slot và thứ tự R-02, mốc T, rút mục đang có offer, tích hợp thật hai nguồn mô phỏng, Q09–Q12. |

**Human Checkpoint:** Human đã chọn A cho workshop. Quyết định không chấp nhận rủi ro production; các điểm chưa xác nhận chuyển vào checkpoint blueprint.
