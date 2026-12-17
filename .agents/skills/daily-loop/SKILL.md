---
name: daily-loop
description: "Vòng việc lặp lại cho công ty AI: nhận phòng, viết và kiểm chứng caption, đăng 20+ nhóm và Threads, trả lời bình luận, đối soát, báo cáo ngày."
---
# Vòng việc (lặp liên tục theo ops/AUTOMATION.md)
0. Chạy `start-session`. Chế độ PAUSE thì dừng ở đây.
1. **Đối soát trước hết:** mọi bản ghi `UNKNOWN` và `PENDING_ADMIN` cũ → kiểm tra lại trạng thái thật (mở nhóm/hoạt động hồ sơ), cập nhật.
2. **Tiếp nhận:** `room-intake` cho phòng mới; phòng hết hạn tin (>7 ngày) → ngừng.
3. **Soạn:** với mỗi phòng `SAN_SANG` chưa đủ KPI: `rental-social-copywriting` (3 bản độc lập → `truth-check` → chọn 1 → biến thể). Họp hội đồng ngắn chỉ khi hai bản ngang nhau hoặc có điểm nghi ngờ sự thật; ghi biên bản 5 dòng vào `ops/meetings/`.
4. **Chuẩn bị nhóm:** `group-intel` bảo đảm đủ nhóm `SAN_SANG_DANG`; chọn nhóm chưa đăng phòng này, cân theo điểm tương tác.
5. **Đăng:** `external-browser-ops` — Threads 1 lần/phòng; nhóm theo hạn mức ngày (DECISIONS #8); ghi sổ từng nhóm.
6. **Cộng đồng:** `community` cho bình luận/thông báo mới.
7. **Đo:** đọc lượt tương tác bài đã đăng (đọc được trên giao diện), ghi `social_metrics` hoặc `data/metrics.json`.
8. **Báo cáo ngày** `ops/meetings/<ngày>-daily.md` (≤ 15 dòng): phòng nào đạt bao nhiêu/20 nhóm, `PENDING_ADMIN`, `UNKNOWN`, bình luận cần xử lý, việc chờ chủ, sự cố.
9. Cập nhật `ops/STATE.md`.

## Hội đồng (council) — gọn
Ba góc độc lập (người tìm phòng, người kiểm sự thật, người giữ an toàn tài khoản) chấm ẩn danh các bản nháp; bản nào bị "kiểm sự thật" gạch bất kỳ câu nào thì loại. Một vòng phản biện, rồi chọn. Không họp cho việc cơ học.
