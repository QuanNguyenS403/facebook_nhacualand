# Khi có gì đó hỏng — agent tự xử, không hỏi chủ
Chế độ: **NORMAL** → **DEGRADED** (một kênh/dịch vụ hỏng, phần còn lại chạy) → **PAUSE** (có `ops/PAUSE`, dừng mọi thao tác ghi ra ngoài).
Mỗi sự cố: ghi `incidents` (hoặc `data/incidents.json` nếu chưa nối bảng) và `ops/queue/` chỉ khi cần chủ.

| Sự cố | Dấu hiệu | Agent tự làm | Chuyển hàng đợi khi |
|---|---|---|---|
| Browser Pane mất phiên Facebook/Threads | Màn hình đăng nhập, đăng xuất | Dừng riêng kênh đó; kênh còn lại chạy; soạn bài vào hàng chờ | Luôn (chủ đăng nhập lại — 1 thao tác) |
| Checkpoint, 2FA, captcha, xác minh danh tính | Trang xác minh | **Dừng kênh ngay**, không thử vượt qua, không bấm lại | Luôn |
| Cảnh báo/hạn chế đăng, "bạn đăng quá nhanh", bài bị gỡ hàng loạt | Thông báo của nền tảng | Dừng đăng nhóm 24h; giảm hạn mức 50% khi mở lại; ghi nhóm nào gây ra | Lặp 2 lần trong 14 ngày |
| Nhóm bị gỡ bài/đuổi/cấm đăng | Bài biến mất, thông báo | `SKIPPED_RULES`/`REJECTED` cho nhóm đó, đọc lại luật | Không |
| Bài đăng mơ hồ | Không thấy permalink | `UNKNOWN`; lượt sau tìm lại ở nhóm/hoạt động hồ sơ; **không đăng lại** | Không xác định được 24h → giữ `UNKNOWN`, bỏ nhóm đó cho phòng này |
| Bài chờ quản trị viên | "Đang chờ duyệt" | `PENDING_ADMIN`; kiểm tra sau 24h | Không |
| Máy tắt/mạng mất/phiên Antigravity đóng | Việc quá hạn khi bật lại | Chạy bù theo thứ tự ưu tiên, bỏ slot quá 6 giờ, **không đăng dồn** | Quá 48 giờ |
| Tin phòng hết hạn (>7 ngày) | `han_tin` qua | Ngừng đăng + ngừng xác nhận còn trống | Luôn (chủ cập nhật hoặc gỡ phòng) — nhưng không chờ |
| Dữ kiện phòng thiếu/mâu thuẫn | `room-intake` báo | Không đăng phòng đó, làm phòng khác | Luôn |
| Dịch vụ AI lỗi | 5xx/hết hạn mức | Mô hình dự phòng đã duyệt; vẫn lỗi thì bỏ slot, **không dùng caption cố định thay thế** | Lặp 3 ngày |
| `truth-check` loại hết | 0 bản đạt sau 2 vòng | Bỏ slot, ghi bài học | Lặp 5 slot liền |
| Bình luận nghiêm trọng (khiếu nại, đe dọa, tiền, pháp lý) | Phân loại ĐỎ | Không trả lời nội dung; xếp hàng | Luôn |
| Test hỏng sau khi sửa | `npm run test:unit` đỏ | Hoàn tác về commit tốt, ghi bài học | Hỏng 3 lần cùng chỗ |
| Hết dung lượng/DB hỏng | Lỗi ghi | Dừng ghi, tạo `ops/PAUSE`, khôi phục `.backup` gần nhất | Không khôi phục được |

**Im lặng quá 72 giờ:** mỗi file trong `ops/queue/` có dòng "Nếu chủ im lặng 72h" — agent làm đúng phương án **an toàn nhất** (thường: giữ kênh đó tạm dừng). Không bao giờ chọn phương án tốn tiền, xóa dữ liệu, hay quyết định pháp lý.
