---
name: room-intake
description: "Nhận phòng mới từ chủ (thư mục ops/rooms/<ma-phong>/), kiểm tra đủ dữ kiện và media, tạo bản ghi phòng hợp lệ hoặc ghi hàng đợi nếu thiếu."
---
# Tiếp nhận phòng
1. Quét `ops/rooms/*/phong.md` chưa có `status:`. Chủ cũng có thể gửi trực tiếp trong chat: lưu lại thành thư mục cùng cấu trúc.
2. Kiểm tra theo mẫu ở `ops/rooms/README.md`. Bắt buộc: địa chỉ/điểm mốc, giá, tình trạng trống, ≥ 1 ảnh. Nên có: điện/nước/mạng/dịch vụ, chỗ để xe, video.
3. Đối chiếu ảnh/video với mô tả: điểm nào trong mô tả mà media mâu thuẫn → ghi vào `ghi_chu_kiem_chung`, không tự sửa dữ kiện; mâu thuẫn nghiêm trọng (giá, địa chỉ) → không đăng, ghi queue.
4. Kiểm tra media là của chủ cung cấp, không có watermark của bên khác, không lộ thông tin cá nhân (mặt người, biển số, giấy tờ); lộ → che bằng ffmpeg hoặc bỏ file và ghi chú.
5. Đủ → ghi `status: SAN_SANG`, `ngay_nhan`, `han_tin` (= ngày nhận + 7 ngày, DECISIONS #10). Thiếu → `status: THIEU_DU_LIEU` + 1 file queue nêu đúng trường thiếu (không chờ).
6. Ghi vào `listings` qua lệnh `npm run` đã có test (xem `ops/DB_MAP.md`); chưa có lệnh thì ghi vào `ops/STATE.md` và để `engineer` xây.
