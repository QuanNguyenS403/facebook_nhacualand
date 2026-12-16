# Hàng đợi: Lỗi phiên đăng nhập & sai tài khoản khi xuất bản Ca Tối (2026-12-16 19:45)
- **Ngày tạo**: 2026-12-16 19:48 (+07:00)
- **Mức**: ĐỎ (tài khoản / phiên đăng nhập)
- **WorkOrder / Slot**: `WO_1797425126695_8590` / `slot_2026-12-16_1945`
- **Tình huống**:
  - Tiến trình `node scripts/company_orchestrator.js` (PID `2412`) chạy lúc `19:45:02` đã vượt qua bước 1–3 (Hội đồng 6 vai trò, Rule 5 `PASS` cả 3 kênh, dựng xong video `D:\Facebook\data\videos\reel_roomtour_1797425159184.mp4`, `CUSTOMER_MEDIA_QA_GATE PASS`).
  - Tại bước 4 (xuất bản qua Playwright `Profile 38`), cả 3 kênh đều bị chặn do lỗi phiên/tài khoản:
    1. **Instagram**: `Brand Asset Guard` phát hiện `@unknown` (khác `@nhacualand`).
    2. **Facebook**: `SESSION_EXPIRED | PLAYWRIGHT_FB` — phiên Facebook trong `Profile 38` đã hết hạn hoặc chưa đăng nhập ([fb_proof_1797425241657.png](file:///d:/Facebook/data/screenshots/fb_proof_1797425241657.png)).
    3. **Threads**: `BRAND_GUARD_BLOCKED | PLAYWRIGHT_THREADS` — đang đăng nhập `@joeycrh` (khác `@nhacualand`) ([threads_proof_1797425250150.png](file:///d:/Facebook/data/screenshots/threads_proof_1797425250150.png)).
- **Nguyên nhân ghi nhận**: `Profile 38` đã được dọn dẹp lúc `19:20` để chuyển sang External Browser (Antigravity Browser Pane) theo `AGENTS.md`, nhưng `scripts/company_orchestrator.js` vẫn đang gọi đường Playwright RPA (`Profile 38`) khi thiếu Meta API Live, dẫn tới khởi tạo lại profile trống/sai tài khoản.
- **Việc cần chủ xử lý**:
  - Đăng nhập đúng tài khoản Nhà Của Land (**Facebook Page Nhacualand**, **Threads `@nhacualand`**, **Instagram `@nhacualand`**) trên External Browser Pane (hoặc cập nhật lại luồng `company_orchestrator.js` / `publish-executor.js` nếu muốn tách hẳn khỏi Playwright `Profile 38`).
