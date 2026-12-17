---
name: truth-check
description: "Cổng kiểm sự thật cho caption và trả lời bình luận: mọi câu phải truy được về dữ liệu phòng do chủ cung cấp."
---
# Kiểm sự thật
Đầu vào: caption + `phong.md` + danh sách media. Với từng câu/số liệu:
1. Dữ kiện (giá, địa chỉ, điện/nước, giờ giấc, tiện ích, tình trạng) có đúng dòng trong `phong.md`? Số khớp từng chữ số? Đơn vị đúng?
2. Tính từ ("rộng", "thoáng", "yên tĩnh") có thấy trong ảnh/video hoặc dữ liệu? Không thấy → bỏ.
3. Có khẳng định "còn trống" khi tin quá hạn (DECISIONS #10)? → loại.
4. Có SĐT đúng `0988096608`? Có đủ mọi ảnh/video chủ cung cấp được đính kèm?
5. Có lộ thông tin cá nhân, đánh giá/lời khách bịa, hứa cọc/giảm giá/pháp lý? → loại.
6. Media AI có nhãn "Ảnh minh họa tạo bằng AI" và không trình bày như phòng thật?
Kết quả: `DAT` hoặc `LOAI` + danh sách câu vi phạm. Một câu vi phạm là loại cả bản (viết lại, không vá tạm).
