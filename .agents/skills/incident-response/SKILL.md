---
name: incident-response
description: Xử lý sự cố đăng bài, token, kênh, DB theo runbook, không hỏi chủ.
---
# Xử lý sự cố
1. Ghi `incidents` (mức, thành phần, kênh, thông điệp). 2. Tra RUNBOOK_MAT_KET_NOI.md, làm đúng cột "Agent tự làm".
3. Cách ly: chỉ tạm dừng đúng kênh/thành phần hỏng, phần khác chạy tiếp.
4. Sau khi xử lý: `reconcile`, xác nhận bằng số liệu; đánh dấu `resolved_at`.
5. Chỉ chuyển hàng đợi khi cột "Chuyển hàng đợi khi" đúng. Mỗi file hàng đợi gồm: sự cố, bằng chứng, 1 thao tác chủ cần làm, và dòng "Nếu chủ im lặng 72h: <phương án an toàn nhất>".
6. Lặp lại 3 lần → viết bài học và đề xuất sửa gốc rễ qua `self-improve`.
