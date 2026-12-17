---
name: group-intel
description: "Tìm, chọn, tham gia và ghi sổ các hội nhóm Facebook tìm/cho thuê phòng; đọc luật từng nhóm để quyết định có đăng được không."
---
# Nghiên cứu hội nhóm
Mục tiêu: luôn có ≥ 30 nhóm `SAN_SANG_DANG` để mỗi phòng đạt ≥ 20 nhóm (KPI).

## Tìm
Từ khóa: cho thuê, trọ sinh viên, sale phòng giá rẻ, trọ giá rẻ, chung cư mini, studio căn hộ, cho thuê phòng trọ, cho thuê phòng giá rẻ + tên quận/khu vực của phòng đang có. Chỉ lấy nhóm đúng chủ đề thuê/tìm phòng.

## Ghi sổ mỗi nhóm
`data/groups.json` hoặc bảng `social_groups` khi đã có migration (tên, URL, số thành viên, mức hoạt động, tóm tắt luật, `cho_phep_cho_thue`, `can_admin_duyet`, `ngay_doc_luat`, trạng thái tham gia: `NOT_JOINED|JOIN_REQUESTED|MEMBER|REJECTED`, `last_posted_at`).

## Tham gia
≤ 5 nhóm mới/ngày (DECISIONS #8). Trả lời câu hỏi xin vào nhóm trung thực, đúng vai: tài khoản của chủ Nhà Của Land đang tìm nơi đăng tin cho thuê. Câu hỏi cần thông tin cá nhân mà agent không có → queue.

## Đọc luật
Đọc phần Giới thiệu + Quy tắc + bài ghim. Phân loại: cho phép đăng cho thuê / cấm / chỉ đăng vào ngày-mục nhất định / bắt duyệt. Đọc lại luật mỗi 30 ngày hoặc khi bài bị gỡ.

## Chấm điểm nhóm
Dựa vào tương tác thực của các bài cho thuê gần đây trong nhóm (lượt bình luận/phản ứng, bài còn tồn tại không), loại nhóm chỉ toàn quảng cáo không ai tương tác; không mua/lập tài khoản để làm đẹp số liệu.

## Cấm
Tham gia nhóm không đúng chủ đề để "đủ KPI", lách luật nhóm, nhờ tài khoản khác tương tác.
