# Hàng đợi: Ràng buộc Meta API khi không có doanh nghiệp
- **Ngày tạo**: 2026-12-15
- **Mức**: ĐỎ (ảnh hưởng kiến trúc kênh đăng & xét duyệt Meta App)
- **Tình huống**: Chủ sở hữu không có pháp nhân doanh nghiệp, nên không thể thực hiện **Meta Business Verification** (xác minh doanh nghiệp bằng giấy phép kinh doanh/mã số thuế).
- **Thực tế chính sách Meta**:
  1. **Standard Access (Quyền tiêu chuẩn)**: Không cần Business Verification và không cần App Review nếu App chỉ dùng nội bộ cho chính tài khoản/Page/IG/Threads của chủ sở hữu (Admin/Developer/Tester trên App Dashboard).
  2. **Advanced Access (Quyền nâng cao / Live Mode công khai)**: Meta hiện yêu cầu Business Verification gắn với Meta Business Portfolio cho hầu hết quyền đăng tải công khai (`pages_manage_posts`, `instagram_content_publish`, `threads_content_publish`). Nếu App ở chế độ Development Mode, bài đăng qua API trên Facebook Page có thể bị giới hạn chỉ hiển thị với người có vai trò trên App (Admin/Tester), không hiển thị công khai với người lạ.
- **Việc cần chủ kiểm tra/chốt**:
  - Kiểm tra lại Meta App hiện tại đang gắn với `.env` đã ở chế độ Live hay Development, và bài đăng qua `lib/facebook-api.js` có hiển thị công khai cho tài khoản ngoài hay không.
  - Nếu bị chặn Live Mode do thiếu Business Verification, cân nhắc: (a) Dùng hộ kinh doanh cá thể để xác minh nếu muốn dùng API chính thức thuần túy, hoặc (b) Dùng nền tảng trung gian đã xác minh sẵn (như Make/Buffer/aggregator) hoặc điều chỉnh lại phương án ở mục #4 trong `ops/DECISIONS.md`.
