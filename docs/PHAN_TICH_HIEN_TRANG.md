# Phân tích hiện trạng — cập nhật theo quy trình mới (17/12/2026)

## K. Quy trình mới của chủ (AGENTS v5 Antigravity, DECISIONS, rental-sale-workflow)
Chủ gửi phòng kèm media → agent viết caption đủ dữ kiện + SĐT `0988096608` → đăng ≥ 20 hội nhóm Facebook + 1 bài Threads `@nhacualand` qua Browser Pane; không dùng Meta API, Chrome Profile 38, Instagram.

**Hệ quả với mã hiện có (đọc tĩnh, chưa chạy trên Windows):**
- Pipeline cũ (orchestrator, `publish_now.js`, Graph API v21.0, Playwright/CDP, 3 publisher, Instagram) ngoài đường đăng → đóng băng. Hạn Graph API 21/01/2027 không còn là rủi ro **nếu** đường API bị bỏ hẳn.
- Cổng caption cũ (`evaluateOmnichannelCaptions`, Rule 5) loại giá/SĐT/URL → mâu thuẫn với quy trình mới; cần cổng mới `lib/rental-gate.js`.
- `publications` không ghi được nhiều nhóm với một biến thể (UNIQUE) → cần migration.
- Chưa có mã cho sổ nhóm, sổ bình luận, kiểm tra hạn mức, báo cáo ngày.
- Rủi ro mới: đăng hàng loạt vào nhóm bằng tự động hóa giao diện có thể bị Facebook hạn chế tài khoản; hạn mức bảo thủ ở DECISIONS #8 là giả định, chưa đo.
- Skill `rental-social-copywriting`, `external-browser-ops` chủ nhắc tới nhưng chưa gửi: trong gói là bản nháp.
- Cấu hình `runtime.json` vẫn PRODUCTION/`auto_publish:true`/`dry_run:false`.
- `AGENTS.md` mới chứa email quản trị; repo công khai → nên chuyển private.

Các mục A–J dưới đây mô tả pipeline cũ (commit b0e8bd8); đọc cùng mục K.

---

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

---
# Cập nhật 16/12/2026 — kiểm tra GitHub và cơ sở dữ liệu

## G. GitHub
`git ls-remote` lúc 16/12: nhánh `main` vẫn ở **b0e8bd8** (26/11). **Không có commit mới** kể từ bản phân tích đầu.
Nếu anh đã "huấn luyện" thêm ở máy riêng hoặc ở nơi khác thì phần đó chưa lên GitHub nên tôi chưa thấy. Hãy `git push` nếu muốn tôi đọc.
(Tôi không mở được trang commit của GitHub vì trang này chặn robot; kết luận dựa vào `ls-remote`.)

## H. Cơ sở dữ liệu SQLite (`data/nhacualand.db`)
- **File DB thật không nằm trên GitHub** (`.gitignore` loại `data/*.db`, `data/knowledge/`, `data/meetings/`, `data/outputs/`). Tôi chỉ phân tích được **cấu trúc bảng**, không phải số liệu thật. Muốn biết thực trạng phải kiểm toán DB trên máy anh (Giai đoạn A trong prompt).
- Cấu trúc thiết kế tốt: 23 bảng, WAL, khóa ngoại, hàng đợi việc có khóa thuê (`jobs.lease_*`), `publication_attempts`, `outbox`, `budget_ledger`, `viewing_events` (có hoa hồng dự kiến/đã thu), `daily_rollups`.
- **Thiết kế tốt nhưng dây chưa nối.** Tìm kiếm văn bản trong mã (ước lượng, có thể sót chỗ ghi bằng tên bảng động) cho thấy **12/23 bảng không có lệnh ghi nào** trong `lib/ services/ scripts/`:
  `campaigns, listing_snapshots, claims, assets, asset_rights, asset_links, content_versions, variants, decisions, outbox, social_metrics, daily_rollups`.
  Hệ quả: không có dấu vết ai duyệt/loại bài nào (`decisions`), cổng quyền ảnh không có dữ liệu để kiểm (`assets`, `asset_rights`), không có số liệu tương tác (`social_metrics`), không có tổng hợp ngày.
- `listings`: chỉ được ghi bởi `upsertListing` trong `lib/source-truth.js`, mà hàm này không ai gọi → cổng xác minh phòng chưa từng có dữ liệu thật.
- `budget_ledger`, `incidents`: chỉ `lib/db.js` ghi; chưa có nơi nào ghi sự cố hoặc chi phí khi chạy.

## I. Cấu hình đang ở chế độ chạy thật
`config/runtime.json`: `environment: PRODUCTION`, `dry_run: false`, `auto_publish: true`, `external_publishing: true`, `require_human_approval: false`.
`config/agent_company.json`: `autonomy_level: 100_PERCENT_ZERO_HUMAN_INTERVENTION`.
→ Nếu máy anh đang chạy `run_daily.cmd` theo lịch thì **các lỗi ở mục A đang tác động lên trang thật**. Nên tạm tắt lịch cho tới khi xong Giai đoạn 0.

## J. Điều tôi không xác minh được
- Tên mô hình trong `config/ai_stack_config.json` (`gemini-3.8-flash`, `gemini-4-argon`, `gemini-nano-banana-2.1`, `gemini-omni-1.1-flash`...) tôi **không kiểm chứng được là có thật** ở nhà cung cấp. Agent phải đối chiếu tài liệu chính thức trước khi dựa vào chúng.
- Tên miền, email quản trị, tên mã giảm giá nằm trong repo công khai (`config/agent_company.json`, `config/offer_catalog.json`).
