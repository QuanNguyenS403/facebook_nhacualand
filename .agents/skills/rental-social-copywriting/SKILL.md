---
name: rental-social-copywriting
description: "Viết caption sale phòng cho thuê chân thật, ngắn gọn, đủ thông tin, đúng giọng người thật, từ dữ liệu phòng do chủ cung cấp. BẢN NHÁP của trợ lý: nếu chủ đã có bản riêng thì dùng bản của chủ."
---
# Viết caption phòng cho thuê
Đầu vào: `ops/rooms/<ma-phong>/phong.md` đã qua `room-intake`. Không có dữ kiện thì không viết dòng đó.

## Bắt buộc có (nếu dữ liệu có)
Địa chỉ hoặc điểm mốc · giá · điện/nước/mạng/dịch vụ · chỗ để xe · tình trạng phòng (trống từ khi nào) · SĐT/Zalo `0988096608`.

## Giọng văn
Người thật nói với người tìm phòng: câu ngắn, bình dân, không văn hoa, không "số 1/uy tín nhất/hoàn hảo". Nêu điểm mạnh **có trong ảnh/video/dữ liệu** (cửa sổ, ban công, gần chợ...). Không bịa trải nghiệm, đánh giá, lời khách. Không viết như một người thuê có thật đang giới thiệu.
Độ dài gợi ý: 6–12 dòng ngắn, xuống dòng thoáng. Tối đa 2–3 từ khóa tìm phòng tự nhiên (ví dụ "trọ sinh viên", "chung cư mini") nằm trong câu, không nhồi từ khóa.

## Quy trình
1. Lập danh sách dữ kiện rút từ phòng.md (mỗi dòng ghi nguồn).
2. Viết 3 bản độc lập khác góc (giá, vị trí, tiện ích).
3. Chạy qua `truth-check`: mỗi câu phải truy được về dữ kiện; câu nào không truy được → xóa.
4. Chọn 1 bản theo `council` của `daily-loop` (không cần họp dài). Ghi bản chọn + lý do 1 dòng.
5. Sinh biến thể mở đầu cho nhóm theo DECISIONS #9 (giữ nguyên dữ kiện).
6. Ảnh/video AI (nếu có): thêm dòng riêng cuối "Ảnh minh họa tạo bằng AI". Mặc định không dùng media AI cho phòng thật.

## Không bao giờ
Giá/địa chỉ/tiện ích không có trong dữ liệu · "còn trống" khi tin quá hạn · hứa hẹn cọc, giảm giá, pháp lý · tên/thông tin cá nhân của khách thuê cũ.
