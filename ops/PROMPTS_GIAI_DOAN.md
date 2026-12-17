# Prompt từng giai đoạn (dán vào Antigravity; mỗi prompt có điều kiện dừng và bằng chứng)
Đầu mọi prompt: "Đọc AGENTS.md, ops/DECISIONS.md, ops/STATE.md. Không hỏi chủ; việc ĐỎ ghi ops/queue/ rồi làm tiếp."

**A — Kiểm toán.** "Thực hiện Giai đoạn A trong MASTER_PROMPT.md. Chỉ đọc. Dừng khi docs/KIEM_TOAN_DB.md có 5 phát hiện, băm DB trước/sau bằng nhau; in hai giá trị băm."

**0 — Đóng băng và cổng mới.** "Thực hiện Giai đoạn 0. Dừng khi `npm run test:unit` xanh và lib/rental-gate.js loại 100% ca EVALS-A; in kết quả test và bảng điểm A."

**1 — Sổ nhóm và kho phòng.** "Thực hiện Giai đoạn 1. Dừng khi sổ nhóm có ≥ 30 nhóm kèm luật và có ≥ 1 phòng SAN_SANG; in số liệu."

**2 — Kiểm chứng.** "Dựng tests/golden theo EVALS và chạy. Dừng khi A=100%, B≥80%, C đúng, D đạt; ghi ops/meetings/<ngày>-evals.md."

**3 — Diễn tập và đăng bậc thang.** "Thực hiện Giai đoạn 3 từng bậc. Mỗi bậc kèm ảnh chụp và permalink. Dừng ngay và ghi queue nếu thấy checkpoint, cảnh báo hay hạn chế."

**V — Vòng chạy liên tục.** "Chạy skill daily-loop 2 lượt/ngày theo ops/AUTOMATION.md. Mỗi lượt: start-session, đối soát, nhận phòng, soạn, đăng theo hạn mức, trả lời bình luận, báo cáo ngày, cập nhật STATE. Có ops/PAUSE thì chỉ báo cáo. Không bao giờ chạy publish*, orchestrate*, run_daily.cmd."
