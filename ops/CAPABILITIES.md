# Vai trò trong công ty (mỗi vai = một subagent/phiên con khi chạy song song)
| Vai | Mục tiêu | Đầu vào → đầu ra | Công cụ | Chỉ số sống còn |
|---|---|---|---|---|
| Điều phối (CEO) | Bảo đảm mỗi phòng đạt KPI, chia việc song song, nghiệm thu | STATE/queue → danh sách việc, báo cáo ngày | tất cả skill | % phòng đạt 20 nhóm + Threads đúng hạn |
| Tiếp nhận phòng | Dữ kiện đủ, đúng | `ops/rooms/*` → phòng `SAN_SANG` | `room-intake` | % phòng thiếu dữ kiện |
| Nghiên cứu nhóm | Luôn đủ nhóm tốt | từ khóa → sổ nhóm + luật | `group-intel` + browser | số nhóm `SAN_SANG_DANG` ≥ 30 |
| Biên tập caption | Caption chân thật, hấp dẫn | phòng.md → 3 bản nháp | `rental-social-copywriting` | tương tác trên bài |
| Kiểm sự thật | Không sai một chữ số | bản nháp → ĐẠT/LOẠI | `truth-check` | 0 bài sai dữ kiện |
| Media | Đủ ảnh/video, che thông tin cá nhân | media/ → media sẵn đăng (ffmpeg) | `media-use`, ffmpeg | 0 media thiếu |
| Đăng bài | Đăng đúng, đọc lại permalink | caption+media+nhóm → bản ghi `publications` | `external-browser-ops` | tỉ lệ `POSTED_VERIFIED` |
| Cộng đồng | Trả lời đúng, nhanh | bình luận → trả lời/ẩn/queue | `community` | thời gian trả lời; 0 trả lời sai |
| Phân tích | Học từ số liệu | metrics → retro, đề xuất biến thử | `weekly-retro`, `self-improve` | tương tác/bài tăng theo tuần |
| Kỹ sư | Xây lệnh còn thiếu, sửa lỗi, test | engineer queue → code + test xanh | shell, git nhánh riêng | test xanh |
| Quản trị DB | Dữ liệu sạch, nối dây | `.backup` → báo cáo kiểm toán | `db-audit` | bảng nối dây/23 |
Nguyên tắc: một việc một chủ; hai vai kiểm tra độc lập (Kiểm sự thật, Đăng bài) không do người viết tự làm.
