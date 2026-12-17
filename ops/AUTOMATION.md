# Chạy liên tục (thành thật về giới hạn)
**Khác với bản trước:** lịch `claude -p` / Task Scheduler **không điều khiển được Browser Pane**. Browser Pane nằm trong phiên Antigravity và chủ đăng nhập tại đó, nên vòng chạy phải nằm trong phiên đó.

## Cách chạy
1. PC Windows bật 24/7, tắt ngủ/tắt màn hình, Antigravity mở sẵn ở `D:\Facebook`, Browser Pane đã đăng nhập Facebook (hồ sơ của chủ) và Threads `@nhacualand`.
2. Dán prompt "Vòng chạy liên tục" trong `ops/PROMPTS_GIAI_DOAN.md` (mục V). Agent chạy `daily-loop` **2 lượt/ngày** (sáng, chiều theo DECISIONS #8), giữa các lượt đối soát nhẹ.
3. Agent kiểm tra tài liệu Antigravity xem có tính năng lên lịch/chạy nền chính thức không; nếu có thì dùng và ghi vào STATE, nếu không thì dùng vòng lặp trong phiên. **Chưa kiểm chứng khả năng này.**

## Không dùng
`run_daily.cmd`, `run_daily_hidden.vbs`, `npm run orchestrate*`, `npm run publish*` (pipeline cũ, đóng băng — DECISIONS #16). Chủ nên gỡ lịch Windows của chúng nếu đã đặt.

## Khi phiên chết
Mở lại Antigravity, dán lại prompt V. `start-session` đọc `ops/STATE.md` và tiếp tục; việc quá hạn chạy bù theo RUNBOOK.
