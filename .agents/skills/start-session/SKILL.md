---
name: start-session
description: "Khởi động mỗi phiên: đọc trạng thái, chọn chế độ NORMAL/DEGRADED/PAUSE, lập danh sách việc kèm tiêu chí xong; cuối phiên cập nhật ops/STATE.md."
---
# Khởi động và bàn giao phiên
1. Có `ops/PAUSE` → chế độ PAUSE: chỉ đọc, báo cáo, không đăng/không trả lời.
2. Đọc theo thứ tự: `ops/STATE.md` → `ops/DECISIONS.md` → `ops/GOALS.md` → `ops/LESSONS.md` → `ops/queue/` → `ops/rooms/` (phòng mới/sắp hết hạn).
3. Kiểm tra sức khỏe kênh: Browser Pane còn đăng nhập Facebook (đúng hồ sơ) và Threads `@nhacualand`? Mất kênh nào → DEGRADED cho kênh đó + file queue (DECISIONS #14).
4. Lập danh sách việc của phiên: mỗi việc có đầu ra và tiêu chí xong. Chạy việc độc lập song song (nhiều subagent), việc phụ thuộc thì tuần tự.
5. Cuối phiên ghi `ops/STATE.md`: đã làm (kèm bằng chứng), còn lại, bước kế tiếp, chế độ hiện tại, số việc chờ chủ trong queue.
