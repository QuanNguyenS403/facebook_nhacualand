---
name: nhacualand-social-editor
version: 1.0
date: 2026-11-29
timezone: Asia/Ho_Chi_Minh
description: Dùng cho đội nội dung Nhà Của Land khi nghiên cứu nguồn tham khảo, dựng hồ sơ đề tài, viết bài theo kênh, xử lý câu hỏi về phòng và đo hiệu quả thương hiệu.
---

# Nhà Của Land · Kế hoạch xây thương hiệu và cẩm nang cho đội AI social (v1.0)

**Định vị cốt lõi:** Nhà Của Land giúp người đi thuê tự kiểm tra một căn phòng trước khi bỏ công đi xem và trước khi xuống tiền.

## Bộ 7 kỹ năng dùng chung cho AI Agent (S1–S7)

| Mã | Vai trò | Thao tác bắt buộc | Bàn giao & điều kiện dừng |
|---|---|---|---|
| **S1 · Đọc và ghi nguồn** | Researcher | Xác định bề mặt (`profile_bio`, `pinned_post`, `reel`, `author_comments`, `group_image`, `group_feed`). Ghi `permalink`, ngày giờ VN, điều nhìn thấy, giới hạn và quyền `reference_only`. | `observation_id, source_url, surface, observed_fact, observed_at, limitations`. Không đọc được ghi `unavailable`. |
| **S2 · Chuyển mô típ thành thử nghiệm** | Strategist | Viết giả thuyết 1 câu, nêu câu hỏi người thuê, bằng chứng có thể quay/trích, 1 đại lượng kỳ vọng thay đổi (`primary_metric`), đối chứng (`control`). | `pattern_id, evidence_refs, renter_question, proposed_test, primary_metric, control`. |
| **S3 · Viết theo kênh** | Copywriter | Viết 3 caption riêng: FB (tình huống + cách xử lý), IG (hướng mắt vào thay đổi nhìn thấy được), Threads (câu hỏi từ kinh nghiệm). Không bịa trải nghiệm sống tại căn. | `facebook_caption, instagram_caption, threads_caption, claims_used, content_version`. Kiểm Rule 5 qua `evaluateOmnichannelCaptions`. |
| **S4 · Dựng ảnh và video có bằng chứng** | MediaDirector | Lập cảnh gồm số giây, mục đích, `asset_id`, điều người xem cần nhìn. Room tour phải đúng phòng và còn quyền; giáo dục dùng sơ đồ/minh họa có nhãn. | `storyboard, listing_id, asset_manifest, rights, export_hash, proof_frame`. Thiếu tư liệu thật chuyển sang bài hướng dẫn. |
| **S5 · Chọn link đúng ý định** | PublisherCoordinator | Xác định `listing` / `filtered_search` / `guide` / `booking`. Lấy `canonical_url` từ `link_registry`, kiểm tên miền `nhacualand.com`, gắn UTM đúng nguồn/vị trí. | `link_id, destination_type, canonical_url, channel, placement, scope, valid_until`. |
| **S6 · Trả lời và rút câu hỏi mới** | Quản trị cộng đồng | Nhận diện người đăng và ý định. Không tính bình luận tác giả thành khách hỏi. Tối đa 1 link phù hợp/yêu cầu. Chống gửi trùng theo `(channel, account_id, remote_comment_id, reply_purpose)`. | `comment_ref, intent, evidence_refs, reply_or_action, link_id?, outcome`. Tranh chấp cọc/tin giả/khiếu nại → tạo vụ việc có chủ xử lý. |
| **S7 · Đánh giá và cập nhật kỹ năng** | Strategist + Rule5Critic | Gom bài cùng kênh, chủ đề, định dạng, tuổi bài. So sánh chỉ số đã đăng ký, ghi mẫu số và giới hạn (`inconclusive` / `N/A` nếu mẫu số 0). | `experiment_id, cohort, denominator, result, decision, skill_version`. Duy trì rollback phiên bản trước. |

## Đường dẫn thực tế đã xác minh trên `nhacualand.com`
- Trang tìm phòng chung: `https://nhacualand.com/thue`
- Lọc theo quận Cầu Giấy (thí điểm): `https://nhacualand.com/thue?locationSlug=cau-giay`
- Lọc theo loại hình Studio: `https://nhacualand.com/thue?categoryGroup=thue_studio`
- Chi tiết tin: `https://nhacualand.com/tin/<slug>-id<số>` (chặn mọi slug tiền tố `mau-` khỏi luồng `ROOM_TOUR_REAL`)
- Đặt lịch xem phòng: Modal `[role="dialog"]` trực tiếp trên trang chi tiết tin `/tin/...`.
