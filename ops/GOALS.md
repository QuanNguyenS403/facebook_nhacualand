# Mục tiêu (agent đo, báo trong báo cáo tuần)
| # | Mục tiêu | Hạn | Cách đo |
|---|---|---|---|
| G0 | Đóng băng pipeline cũ, có sổ nhóm và sổ bài, bộ EVALS chạy được | 05/01/2027 | Giai đoạn A+0 nghiệm thu |
| G1 | Phòng đầu tiên đạt **≥ 20 nhóm `POSTED_VERIFIED` hoặc `PENDING_ADMIN`** + Threads 1 bài có permalink | 15/01/2027 | `publications` |
| G2 | 14 ngày liên tiếp không cảnh báo/hạn chế; chủ chỉ đọc báo cáo và xử lý hàng đỏ | 31/01/2027 | `incidents`, queue |
| G3 | Mỗi phòng nhận ≥ 1 liên hệ thật trong 7 ngày đầu (chủ báo số cuộc gọi/nhắn; agent đếm bình luận hỏi thật) | liên tục | báo cáo tuần |
| G4 | Thời gian từ lúc chủ gửi phòng đến lúc đủ KPI ≤ 3 ngày | liên tục | `ops/rooms` + `publications` |
