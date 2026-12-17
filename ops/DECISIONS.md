# Quyết định của chủ (agent chỉ đọc). Sửa cột "Đang áp dụng" để đổi.
| # | Câu hỏi | Đang áp dụng (mặc định đề xuất) | Lựa chọn khác |
|---|---|---|---|
| 1 | Loại nội dung | Bài sale phòng cho thuê (thông tin + ảnh + video chủ cung cấp, SĐT `0988096608`) | — |
| 2 | Ngân sách phát sinh | 0đ: không gọi API tính phí; media từ ảnh thật + ffmpeg | Đặt trần tháng cho API ảnh/video |
| 3 | KPI mỗi phòng | Facebook: ≥ 20 hội nhóm liên quan (không đăng trang cá nhân); Threads: 1 bài trên trang cá nhân | — |
| 4 | Đăng bài | External Browser ngay bên cạnh khung chat (Antigravity Browser Pane qua `browser` subagent; chủ đăng nhập trực tiếp, bỏ Meta API & bỏ Chrome Profile 38) | — |
| 5 | Trả lời bình luận | Tự động trên bài của Page, dưới danh nghĩa Page | Chỉ soạn nháp |
| 6 | Tin nhắn riêng | Chỉ soạn nháp vào hàng đợi | Tự trả lời câu hỏi thường gặp |
| 7 | Máy chạy | PC Windows `D:\Facebook`, bật 24/7 | VPS |
| 8 | Nhịp đăng nhóm (mặc định bảo thủ, chủ sửa được) | ≤ 10 bài nhóm/ngày/tài khoản; cách nhau ≥ 5 phút (cố định, không ngẫu nhiên hóa để né phát hiện); một phòng đủ 20 nhóm trong ≤ 3 ngày; tham gia nhóm mới ≤ 5 nhóm/ngày | Nâng dần khi chỉ số tốt và 14 ngày không cảnh báo |
| 9 | Chống trùng | Cùng phòng không đăng lại cùng nhóm trong 7 ngày; giữ nguyên dữ kiện, được đổi câu mở đầu giữa các nhóm; Threads dùng bản gốc | — |
| 10 | Hạn tin | Phòng quá 7 ngày chưa được chủ cập nhật → ngừng đăng và ngừng trả lời "còn trống"; ghi queue, không chờ | Đổi số ngày |
| 11 | Chủ im lặng 72 giờ với việc ĐỎ | Làm phương án an toàn nhất ghi sẵn trong file queue | — |
| 12 | Luật nhóm | Nhóm cấm cho thuê/quảng cáo → `SKIPPED_RULES`; chờ quản trị viên duyệt → `PENDING_ADMIN`, không đăng lại | — |
| 13 | Trả lời bình luận | Dưới danh nghĩa tài khoản đã đăng (nhóm: hồ sơ của chủ; Threads: `@nhacualand`; Page: Page); chỉ theo mẫu và dữ liệu phòng; không giả làm người thuê | Chỉ soạn nháp |
| 14 | Mất phiên đăng nhập / checkpoint | Dừng kênh đó, ghi queue "chủ đăng nhập lại", tiếp tục kênh/việc khác | — |
| 15 | Tự cải tiến | Mỗi tuần thử 1 biến (khung giờ, câu mở đầu, nhóm); không tự sửa AGENTS.md, DECISIONS.md, cổng kiểm duyệt | — |
| 16 | Mã cũ (Graph API, Playwright/CDP, Profile 38, Instagram) | Đóng băng: `external_publishing:false`, không chạy `publish*`/`orchestrate*`/`run_daily.cmd` | Gỡ hẳn sau giai đoạn 0 |
| 17 | Cách chạy liên tục | Phiên Antigravity luôn mở trên PC, chủ đã đăng nhập Browser Pane; vòng lặp theo `ops/AUTOMATION.md` | VPS (chưa kiểm chứng) |
