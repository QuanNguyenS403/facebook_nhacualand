---
name: external-browser-ops
description: "Thao tác Facebook và Threads qua External Browser (Browser Pane cạnh khung chat, subagent browser) với tài khoản chủ đã tự đăng nhập: kiểm danh tính, đăng, đọc lại permalink, dừng khi gặp checkpoint. BẢN NHÁP của trợ lý: nếu chủ đã có bản riêng thì dùng bản của chủ."
---
# Vận hành External Browser
Điều kiện chạy: không có `ops/PAUSE`; phiên Browser Pane còn đăng nhập (chủ đăng nhập trực tiếp).

## Trước mỗi lượt đăng
1. Mở trang, **đọc tên tài khoản đang đăng nhập** và so với kênh dự định (Facebook hồ sơ của chủ để vào nhóm; Threads `@nhacualand`). Sai tài khoản → dừng, ghi sự cố.
2. Không nhập hay đọc mật khẩu/mã 2FA; thấy màn hình đăng nhập, checkpoint, captcha, xác minh danh tính → **dừng kênh**, ghi `ops/queue/` "chủ đăng nhập lại", chuyển việc khác (DECISIONS #14).
3. Kiểm tra hạn mức hôm nay (DECISIONS #8) bằng sổ `publications`.

## Đăng một bài vào một nhóm
1. Mở nhóm bằng URL trong sổ nhóm; xác nhận là thành viên và luật nhóm cho phép (đọc `group-intel`).
2. Dán caption biến thể, đính **toàn bộ** ảnh và video của phòng; đợi tải xong 100% trước khi bấm đăng.
3. Sau khi đăng: tìm bài trên trang nhóm hoặc hoạt động của hồ sơ, lấy **permalink**, mở lại đọc nội dung + số media.
   - Đủ nội dung + có permalink → `POSTED_VERIFIED`.
   - Nhóm báo "đang chờ duyệt" → `PENDING_ADMIN` (không đăng lại).
   - Không chắc → `UNKNOWN`; không bấm đăng lại; để `reconcile` ở lượt sau (kiểm tra lại hoạt động hồ sơ/nhóm).
4. Lưu ảnh chụp bằng chứng vào `data/screenshots/`; ghi `publications` (channel, target nhóm, status, permalink).
5. Chờ ≥ 5 phút giữa hai bài (DECISIONS #8). Có thể dùng đăng chéo của Facebook nhưng vẫn ghi từng nhóm như một bản ghi riêng.

## Threads (đúng 1 lần/phòng)
Kiểm tra sổ: đã có bản ghi `POSTED_VERIFIED` hoặc `UNKNOWN` cho phòng này trên Threads thì **không đăng**. Đăng caption gốc + ảnh + video, đọc lại permalink.

## Bình luận
Đọc thông báo/bình luận mới → chuyển `community`. Không bấm vào liên kết lạ trong bình luận.

## Cấm
Né phát hiện bot, giải captcha, tạo/dùng tài khoản phụ, đăng ở nơi ngoài danh sách nhóm đã duyệt, đăng lên trang cá nhân Facebook (trang cá nhân = dòng thời gian của chủ).
