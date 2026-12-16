# Phân tích hiện trạng facebook_nhacualand (commit b0e8bd8, 26/11/2026 — phân tích ngày 15/12/2026)

## Kết luận
Khung đã có (soạn caption, lọc nội dung, đăng 3 kênh, SQLite). Chưa phải "công ty AI agent":
phần lớn các "agent" là hàm chạy nối tiếp, chưa có tranh luận, chưa có bình luận, đo lường, lịch chạy.
Chưa nên bật tự đăng 100% trước khi sửa mục A.

## A. Lỗi phải sửa trước khi chạy thật
1. **Báo đăng thành công khi chưa chắc đã đăng.** `meta_playwright_publisher.js` bấm Đăng rồi gán `success=true`;
   `threads_playwright_publisher.js` và `instagram_playwright_publisher.js` chờ chữ xác nhận, không thấy vẫn gán `success=true`.
   Hệ quả: DB ghi VERIFIED sai, bài lỗi không bao giờ được đăng lại.
2. **`--dry-run` bị bỏ qua ở `scripts/publish_now.js`** → lệnh tưởng là chạy thử sẽ đăng thật. Không truyền `--message` thì đăng caption mặc định viết sẵn.
3. **Graph API v21.0 hết hạn 21/01/2027** (còn 37 ngày). `config/runtime.json`, `.env.example` vẫn dùng v21.0.
   Nguồn: https://developers.facebook.com/docs/graph-api/changelog/versions
4. **Cổng xác minh phòng không được gọi.** `verifyListingForPublication` chỉ được định nghĩa trong `lib/source-truth.js`,
   không nơi nào trong `lib/`, `services/`, `scripts/` gọi nó.
5. **Lỗi AI → đăng lại đúng mấy caption viết sẵn.** `generateLocalFallback` trong `ai_pipeline.js` trả caption cố định.

## B. "Công ty agent" chưa hoạt động như mô tả
- `agent_council.js`: 6 "vai" là 6 đoạn ghi log. Chỉ Copywriter gọi AI. Không ai phản biện ai.
- Kết quả nghiên cứu không được đưa vào lời gọi viết bài (chỉ truyền topic, pillar, format).
- `findCachedBriefForToday` lấy brief bất kỳ trong ngày, kể cả khác chủ đề.
- Critic không đạt thì không có vòng sửa; orchestrator ném lỗi, mất slot.
- Không có mã trả lời bình luận/tin nhắn, không kéo số liệu reach/tương tác.
- `ingestWebEvent` không được gọi → báo cáo chuyển đổi không có dữ liệu.
- Lịch có 3 khung giờ/ngày nhưng repo không có script đăng ký lịch chạy.

## C. Vì sao agent cứ hỏi lại hoặc đứng im
- Đường dẫn gắn cứng `D:\Facebook`, `C:/Users/ASUS/...`: agent chạy trên cloud hay máy khác không làm được.
- Tài liệu nói ngược nhau (bảng dưới) nên agent phải hỏi.
- Phụ thuộc phiên đăng nhập trình duyệt; hết phiên hoặc checkpoint là dừng.
- Không có file trạng thái bàn giao giữa các phiên, không có hàng đợi cho việc cần chủ quyết.

## D. Mâu thuẫn định hướng
| Chỗ này | Chỗ kia |
|---|---|
| Rule 5: không tên, giá, link, CTA | Cẩm nang: dẫn khách về website, giới thiệu phòng |
| `paid_provider_calls: false`, ngân sách 0đ | Dùng Gemini/Veo/Nano Banana API (tính phí) |
| Tối đa 8 bài/ngày, cách 15 phút (`.env.example`) | 5 bài/ngày, cách 30 phút (cẩm nang) |
| "100% ảnh phòng thật" | Ảnh/video phòng do AI tạo |
| `claim_requirement: verified_real_room_listings` | Code không kiểm tra |
| 2 bài mẫu trong `content_hub/` | Chính chúng vi phạm Rule 5 (đã ghi là bỏ) |

## E. Rủi ro pháp lý và tài khoản
- **Ảnh AI trông như phòng thật** dễ làm người thuê hiểu lầm. Luật AI và Nghị định 142/2026/NĐ-CP (hiệu lực 01/5/2026) yêu cầu
  bên triển khai gắn nhãn nội dung AI có thể bị nhầm là thật
  (https://luatvietnam.vn/tin-van-ban-moi/tu-01-5-2026-noi-dung-ai-gia-giong-noi-hinh-anh-nguoi-that-phai-gan-nhan-186-108844-article.html).
  Tôi không phải luật sư; nên đối chiếu văn bản gốc.
- **Né phát hiện bot** (ẩn `navigator.webdriver`, gõ giả người, thao tác web bằng RPA) có thể khiến tài khoản bị hạn chế. Nên chuyển sang API chính thức.
- **Website** lúc tôi mở hiển thị 16 tin, ít nhất 4 tin có `mau-` trong link. Người thuê có thể tưởng là phòng thật.
- **Repo đang công khai**, chứa email quản trị, hotline, Page ID. Quét mẫu token/khóa không thấy khóa bí mật (chỉ quét commit mới nhất). Nên chuyển private.

## F. Kết quả chạy test
Chạy trên bản sao, Linux, offline, không có token: unit 47/59 đạt, e2e 104/168 đạt.
Một phần lỗi do code viết riêng cho Windows, nên đây **chưa phải** con số trên máy anh. Chạy lại `npm run test:unit && npm run test:e2e` tại đó.
Lưu ý: chưa xác nhận test không chạm tài khoản thật khi có `.env` — chạy trên bản sao không có `.env`.
