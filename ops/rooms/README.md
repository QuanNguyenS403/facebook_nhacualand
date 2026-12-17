# Thư mục phòng (đầu vào duy nhất của quy trình đăng)
Chủ tạo `ops/rooms/<ma-phong>/` gồm `phong.md` và thư mục `media/` (ảnh + video thật của phòng). Hoặc gửi thẳng cho agent trong chat: agent tự lưu thành cấu trúc này.

## Mẫu `phong.md`
```
ma_phong: P-2026-0001
dia_chi: ...            # số nhà, đường, phường/quận, điểm mốc gần
gia_thue: ...           # VND/tháng
dien: ...  nuoc: ...  mang: ...  dich_vu: ...
cho_de_xe: ...
dien_tich: ...  noi_that: ...
tinh_trang: trong tu 17/12   # hoặc sắp trống
doi_tuong: ...          # sinh viên, công nhân, gia đình... (nếu có yêu cầu)
ghi_chu: ...
```
Agent thêm sau khi nhận: `status`, `ngay_nhan`, `han_tin`, `ghi_chu_kiem_chung`. Phòng dùng để thử: thư mục `MAU-001` là ví dụ, **không đăng**.
