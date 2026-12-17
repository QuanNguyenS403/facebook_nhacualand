---
name: self-improve
description: "Vòng tự cải thiện có kiểm soát: học từ kết quả thật rồi đề xuất thay đổi skill/prompt."
---
# Tự cải thiện (có rào chắn)
1. Thu: số liệu tuần, `decisions` (bản bị loại và lý do), sự cố, bình luận hỏi lặp.
2. Tìm mẫu lặp ≥ 3 lần. Mỗi mẫu → một giả thuyết đo được ("bài có câu hỏi cuối tăng bình luận ≥ 20%").
3. Thử đúng 1 biến/tuần, chia ngẫu nhiên theo slot; chưa đủ 20 bài mỗi nhóm thì không kết luận.
4. Kết quả tốt → viết đề xuất vào `ops/proposals/<ngày>-<tên>.md` (thay đổi gì, bằng chứng, rủi ro, cách hoàn tác).
5. Phiên `engineer` áp đề xuất trên nhánh git riêng, chạy EVALS; EVALS mục A phải 100% mới được gộp. Biến thử hợp lệ: câu mở đầu, khung giờ, thứ tự nhóm, độ dài caption trong giới hạn; **không** thử tăng tần suất vượt DECISIONS #8.
**Cấm tự sửa:** AGENTS.md, DECISIONS.md, cổng kiểm duyệt (`lib/governance.js`, `lib/source-truth.js`), phần Ranh giới cứng của AGENTS.md, và các skill `external-browser-ops`, `incident-response` (liên quan an toàn tài khoản). Những thay đổi đó → ops/queue/ cho chủ.
