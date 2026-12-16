---
name: weekly-retro
description: >-
  Quy trình rút kinh nghiệm hằng tuần từ số liệu chuyển đổi và nhật ký lỗi.
  Sử dụng vào cuối tuần để tổng kết KPI theo ops/GOALS.md, cập nhật ops/LESSONS.md và đề xuất thử nghiệm tuần mới.
---

# Rút kinh nghiệm tuần (Weekly Retro)

> Tham chiếu vai trò `analyst` trong [../daily-cycle/references/agents.md](../daily-cycle/references/agents.md).

## Các bước thực hiện
1. Giao `analyst` thu số liệu tuần (`npm run metrics:pull`, `npm run report:weekly`).
2. Đối chiếu kết quả thực tế với `ops/GOALS.md`.
3. Rà lại các biên bản bài bị loại và nhật ký lỗi đăng trong tuần.
4. Cập nhật `ops/LESSONS.md` (gộp bài trùng, giữ tối đa **60 dòng**).
5. **Quy tắc 3 lần**: Bài học nào gặp từ 3 lần trở lên → đề xuất đưa vào skill hoặc test tự động thông qua `ops/queue/`.
6. Viết báo cáo tuần: đã đạt gì, chưa đạt gì, và chọn đúng **1 thử nghiệm** cho tuần sau (chỉ đổi 1 biến).

> [!CAUTION]
> Không tự sửa `AGENTS.md`, `ops/DECISIONS.md` hoặc các cổng kiểm duyệt trong quy trình này.
