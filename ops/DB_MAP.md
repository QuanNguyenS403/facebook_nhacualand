# Bản đồ cơ sở dữ liệu — dùng trong quy trình mới
Nguồn: `lib/db.js` (23 bảng; kiểm tra tĩnh 16/12/2026, chưa chạy trên DB thật). Quy trình mới đăng bằng Browser Pane nên agent ghi sổ qua lệnh `npm run` có test do `engineer` xây; **chưa có lệnh nào, vì vậy giai đoạn 1 có thể dùng tạm `data/*.json`** (ghi rõ trong STATE) rồi chuyển vào DB.

| Bảng | Dùng cho | Ghi chú |
|---|---|---|
| listings (+ listing_snapshots, claims) | Phòng chủ gửi: giá, địa chỉ, `valid_until` = hạn tin | `upsertListing` hiện không ai gọi → nối từ `room-intake` |
| assets / asset_rights / asset_links | Ảnh/video của chủ, quyền dùng, cờ AI | Chưa có mã ghi |
| content_versions / variants | Caption gốc và biến thể theo nhóm; băm chống trùng | Chưa có mã ghi |
| decisions | Biên bản chọn bản caption, lý do | Chưa có mã ghi |
| publications / publication_attempts | **Mỗi nhóm một bản ghi**; trạng thái `POSTED_VERIFIED/PENDING_ADMIN/UNKNOWN/FAILED/SKIPPED_RULES` + permalink + ảnh chụp | ⚠️ `UNIQUE (variant_id, account_id, content_version)` **chặn đăng cùng biến thể vào nhiều nhóm** → cần migration thêm `target_id` (nhóm) vào khóa và cột `channel` |
| social_metrics, daily_rollups | Tương tác theo bài/nhóm, tổng ngày | Chưa có mã ghi |
| incidents | Sự cố, hạn chế, mất phiên | Có thể đã ghi bởi orchestrator cũ; kiểm tra |
| budget_ledger | Chi phí (kỳ vọng 0đ) | — |
| web_events, viewing_events, attribution | Đường từ bài đăng → xem phòng trên website | Chỉ dùng nếu chủ muốn đo; caption nay có SĐT nên đo bằng lượt gọi/nhắn do chủ báo |
| campaigns, work_orders, jobs, briefs, outbox, migration_audit | Hạ tầng của pipeline cũ | Đóng băng cùng pipeline cũ (DECISIONS #16), chỉ đọc |

**Bảng cần thêm (migration, giai đoạn 1):** `social_groups` (id, url, tên, thành viên, tóm tắt luật, `cho_phep_cho_thue`, `can_admin_duyet`, `ngay_doc_luat`, trạng thái tham gia, `last_posted_at`, điểm tương tác) và `comments` (id/permalink, bài, loại, đã trả lời, thời điểm).
Quy tắc: không ghi SQL trực tiếp vào DB thật; phân tích dùng `.backup`.
