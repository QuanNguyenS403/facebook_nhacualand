---
name: nhacualand-ai-agent-company
version: "nhacualand-social-editor@1.0"
description: Hệ thống công ty AI Agent tự động hóa 100% không qua duyệt tay (Meta Fanpage + Instagram + Threads + Google Flow/Veo Video & Nano Banana Image + SQLite WAL + Research & 6-Role Council) cô lập duy nhất tại D:\Facebook cho Nhà Của Land (nhacualand.com).
---

# Nhà Của Land — Autonomous AI Agent Company (`D:\Facebook`)

Hệ thống công ty AI Agent độc lập 100% chỉ duy nhất tại `D:\Facebook`, vận hành tự động hóa hoàn toàn không cần duyệt thủ công cho thương hiệu **Nhà Của Land** ([nhacualand.com](https://nhacualand.com)) — nền tảng giúp người đi thuê tự kiểm tra một căn phòng trước khi bỏ công đi xem và trước khi xuống tiền.

> Cẩm nang nghiệp vụ đầy đủ xem tại [docs/nhacualand-social-editor.md](file:///d:/Facebook/docs/nhacualand-social-editor.md) (`nhacualand-social-editor@1.0`), nạp trực tiếp vào runtime qua [lib/social-editor-skill.js](file:///d:/Facebook/lib/social-editor-skill.js).

## Kiến trúc vận hành nâng cấp
1. **Cơ sở dữ liệu SQLite WAL & Kho tri thức (`lib/db.js`, `lib/knowledge-seed.js`, `scripts/migrate_json_to_sqlite.js`)**:
   - Bảng điều phối & xuất bản: `campaigns`, `work_orders`, `jobs`, `listings`, `assets`, `asset_rights`, `briefs`, `publications`, `publication_attempts`, `web_events`, `viewing_events`, `attribution`, `budget_ledger`, `incidents`.
   - Bảng tri thức & thử nghiệm (`nhacualand-social-editor@1.0`): `observations` (chống trùng theo `source_url + surface + fingerprint`), `patterns`, `pattern_evidence`, `link_registry`, `reply_intents`, `experiments`, `experiment_variants`.
   - Hỗ trợ sao lưu nóng (`npm run db:backup`) và đối soát trạng thái từng kênh (`QUEUED → SUBMITTING → VERIFIED / UNKNOWN / FAILED / PARTIAL`).
2. **Xác minh nguồn phòng & bản quyền theo từng tài sản (`lib/source-truth.js`, `config/product-truth-status.json`)**:
   - Chặn mọi tin demo (`is_demo=1` hoặc slug `mau-*`), tin hết phòng hoặc hết hạn quyền. Thiếu nguồn thật → chuyển nhánh `renter_education` có nhãn minh họa.
3. **Nghiên cứu theo đề tài & Hội đồng 6 vai trò gắn S1–S7 (`services/research_agent.js`, `services/agent_council.js`)**:
   - Cache nghiên cứu chuẩn hóa theo `ngày VN + chủ đề + trụ cột + skill_version` (`P0.1`).
   - Tuần tự 6 pha: `Researcher (S1) → Strategist (S2) → Copywriter (S3) → Rule5Critic (Rule 5 + REVISE_UTILITY) → MediaDirector (S4) → PublisherCoordinator (S5)`.
   - Mọi caption bắt buộc vượt qua `evaluateOmnichannelCaptions` (Rule 5: ngắn 2–4 câu, bình dân, 0 quảng cáo, 0 tên thương hiệu/giá/URL/CTA).
4. **Xuất bản đa kênh, Sổ link & Quản trị bình luận (`services/publish-executor.js`, `lib/facebook-api.js`, `lib/community-reply.js`)**:
   - Đối chiếu `link_registry` trước khi gắn nguồn `post_exact`, giữ link bio ở cấp `channel_campaign`.
   - Quản trị phản hồi qua `reply_intents` chống gửi trùng theo `(channel, account_id, remote_comment_id, reply_purpose)`, tách bình luận tác giả khỏi câu hỏi khách thật.
5. **Đo lường chuyển đổi theo cửa sổ giờ VN & Ngân sách 0đ (`lib/attribution.js`, `lib/experiment-analyst.js`, `scripts/weekly_report.js`)**:
   - Theo dõi `visit → viewing.requested → viewing.confirmed → viewing.attended` theo mốc thời gian hợp lệ (không tụt trạng thái khi event đến lệch thứ tự).
   - Báo cáo tuần lọc đúng cửa sổ `[start, end)` theo `Asia/Ho_Chi_Minh`, tách riêng số liệu tích lũy, tách `commission_expected_vnd` khỏi `commission_collected_vnd`, và khóa chi tiêu tăng thêm ở mức `0đ` (`npm run report:weekly`).
