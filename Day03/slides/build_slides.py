from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

INK = RGBColor(0x1F, 0x29, 0x37)
MUTED = RGBColor(0x5B, 0x66, 0x75)
ACCENT = RGBColor(0x0F, 0x76, 0x6E)
BAND = RGBColor(0xE6, 0xF2, 0xF0)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank = prs.slide_layouts[6]


def box(slide, x, y, w, h, text, size, color=INK, bold=False, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = color
    r.font.name = "Calibri"
    return tb


def bullets(slide, x, y, w, h, items, size=20):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(10)
        r = p.add_run()
        r.text = "\u2022  " + item
        r.font.size = Pt(size)
        r.font.color.rgb = INK
        r.font.name = "Calibri"


def slide(tag, title, items, note=None, size=20):
    s = prs.slides.add_slide(blank)
    band = s.shapes.add_shape(1, 0, 0, prs.slide_width, Inches(1.35))
    band.fill.solid()
    band.fill.fore_color.rgb = BAND
    band.line.fill.background()
    box(s, 0.6, 0.18, 8, 0.4, tag, 14, ACCENT, True)
    box(s, 0.6, 0.55, 12, 0.7, title, 30, INK, True)
    bullets(s, 0.7, 1.75, 11.9, 4.8, items, size)
    if note:
        box(s, 0.7, 6.55, 11.9, 0.6, note, 14, MUTED)
    return s


# Title
s = prs.slides.add_slide(blank)
box(s, 0.8, 2.3, 11.5, 1.0, "MedBook \u2014 Waitlist & Dynamic Rescheduling", 40, INK, True)
box(s, 0.8, 3.4, 11.5, 0.6, "WB3: AI-Assisted Development, Testing & QA", 24, ACCENT, True)
box(s, 0.8, 4.3, 11.5, 0.6,
    "Phạm vi: backend MVP (Waitlist \u2192 Offer \u2192 Booking). Chưa có UI và thông báo ngoài ứng dụng.",
    18, MUTED)

# Activity 1
slide("ACTIVITY 1 \u00b7 Task thực hiện", "Chọn 1 coding task: backend slice CT-01", [
    "Spec chia 4 task: CT-01 backend, CT-02 UI, CT-03 thông báo ngoài app, CT-04 các Open Questions.",
    "Chọn CT-01: đăng ký chờ \u2192 mời FIFO khi bệnh nhân huỷ \u2192 chấp nhận/từ chối/hết hạn \u2192 tạo lịch.",
    "Lý do gộp: các bước chung một transaction, tách ra thì không kiểm thử được trạng thái từ đầu đến cuối.",
    "US phủ: US-01, US-02, US-03; US-04 dùng lại API xác nhận hiện có.",
], "Nguồn: Day03/activity1-development/task-plan.md")

slide("ACTIVITY 1 \u00b7 Implementation Summary", "Thay đổi nhỏ trên code hiện có, thêm module mới", [
    "Mới: waitlistRepository.js, waitlistService.js, waitlist.routes.js, tests/waitlist.test.js.",
    "Sửa: migrate.js (2 bảng + index), server.js (mount route, sweep hết hạn), appointmentService.js (+4 dòng, chỉ khi patient huỷ).",
    "5 API: POST /waitlist, GET /my-waitlist, GET /waitlist (staff), GET /my-offers, POST /offers/:id/respond.",
    "Giữ kiến trúc Route \u2192 Service \u2192 Repository; không sửa test hồi quy.",
], "Nguồn: coding-log.md, api-specification.md")

slide("ACTIVITY 1 \u00b7 Verification", "Test thật trên PostgreSQL: 67/67 pass", [
    "67 test = 47 hồi quy cũ + 20 test mới; lint pass. Lead chạy lại độc lập, kết quả khớp.",
    "AI review tìm 6 vấn đề (2 Major, 4 Minor); sửa 4 vấn đề, hoãn 2.",
    "Giá trị nhất: test sweep hết hạn bị flaky vì phụ thuộc thời gian; đã đổi sang ép expires_at trong DB.",
    "Lead bổ sung LR-01..03: bệnh nhân vừa huỷ có thể bị mời lại chính slot đó; slot quá khứ; offer tồn đọng khi slot bị đặt trực tiếp.",
], "Nguồn: unit-test-report.md, review-report.md")

slide("ACTIVITY 1 \u00b7 Human\u2013AI Collaboration", "AI sinh nhanh, Human giữ phạm vi và quy tắc", [
    "AI làm tốt: lập task, sinh code theo kiến trúc, viết 20 test, tự review khoá dòng và test flaky.",
    "Human quyết định: gộp CT-01 thành một vertical slice; không tự thêm quy tắc cho LR-01; từ chối thêm index ngoài spec.",
    "Human chỉnh: repo thiếu Specification Package nên lead viết doc/specs/waitlist-feature.md từ kết quả Activity 1\u20132.",
    "Thông báo MVP là trong ứng dụng vì MedBook chưa có Notification Service.",
])

slide("ACTIVITY 1 \u00b7 Quality Gate", "PASS \u2014 Ready for QA, kèm rủi ro đã biết", [
    "Đạt 6/6 tiêu chí: đúng phạm vi, BR/AC, test đã chạy, review xong, không còn Critical, rủi ro đã ghi.",
    "Chưa làm: UI, thông báo ngoài ứng dụng, rút tên, đăng ký trùng, đổi lịch cũ sang slot mới.",
    "Chưa kiểm thử tiến trình node server.js với timer nền chạy độc lập.",
], "Nguồn: development-handoff.md")

# Activity 2
slide("ACTIVITY 2 \u00b7 QA Strategy", "API Testing + Integration Testing trên DB thật", [
    "API Testing: kiểm tra hợp đồng, phân quyền, validation, mã lỗi 400/401/403/404/409.",
    "Integration Testing: transaction, khoá dòng, race giữa accept và đặt trực tiếp, hết hạn và sweep.",
    "Không làm End-to-End vì chưa có UI.",
    "Test viết độc lập với test của dev; đối chiếu theo AC/BR, không sao chép.",
], "Nguồn: qa-context.md")

slide("ACTIVITY 2 \u00b7 QA Findings", "18 kịch bản QA: 17 pass sau khi sửa lỗi", [
    "DEF-02 (Medium): ID lớn hơn INT32 làm API trả 500. Đã sửa trong parsePositiveInt; retest pass.",
    "DEF-01/LR-02 (Low): slot quá khứ vẫn nhận lời mời. Còn mở vì spec chưa quy định.",
    "LR-01: bệnh nhân vừa huỷ được mời lại chính slot đó \u2014 xác nhận bằng thực nghiệm; cần quyết định nghiệp vụ.",
    "LR-03: offer pending vẫn còn sau khi slot bị đặt trực tiếp; theo thiết kế vì không giữ slot.",
    "Concurrency, phân quyền, không lộ dữ liệu bệnh nhân khác và độ trễ dưới 500 ms đều đạt.",
], "Nguồn: test-execution-report.md, test-analysis-report.md")

slide("ACTIVITY 2 \u00b7 Human\u2013AI Collaboration", "AI mở rộng kịch bản; Human phân xử lỗi", [
    "AI hỗ trợ tốt nhất: sinh kịch bản theo AC/BR, truy ra nguyên nhân tới đúng hàm.",
    "Human quyết định: sửa DEF-02 ngay, không tự thêm quy tắc cho LR-01 và ngày quá khứ.",
    "Human đã chạy lại bộ QA và npm test để xác nhận số liệu, không dùng số liệu AI tự báo.",
])

slide("ACTIVITY 2 \u00b7 QA Assessment", "Ready with Known Risks", [
    "18/18 AC chức năng đã có bằng chứng; hồi quy 67/67 pass; lint pass; không còn lỗi Critical/High.",
    "Chưa phù hợp triển khai thật cho đến khi chốt LR-01, DEF-01, LR-03 và kiểm tra tiến trình nền độc lập.",
    "Việc tiếp theo: chốt quy tắc nghiệp vụ, thêm UI, kênh thông báo ngoài ứng dụng.",
], "Nguồn: qa-assessment.md")

prs.save(r"e:\THAC SI\MHNNL\MedBook-Case-Study-Base\Day03\slides\WB3-MedBook-Slides.pptx")
print("saved")
