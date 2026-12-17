---
name: db-audit
description: Kiểm toán cơ sở dữ liệu thật (Giai đoạn A) trên bản sao, chỉ đọc.
---
# Kiểm toán DB
Giao `db-steward`. Bản sao: `sqlite3 data/nhacualand.db ".backup data/backups/audit.db"`. Chạy trên `audit.db`:
```sql
SELECT channel,status,COUNT(*) FROM publications GROUP BY 1,2;
SELECT COUNT(*) AS verified_khong_post_id FROM publications WHERE status='VERIFIED' AND (provider_post_id IS NULL OR provider_post_id='');
SELECT status,COUNT(*),SUM(lease_until IS NOT NULL AND lease_until < strftime('%Y-%m-%dT%H:%M:%fZ','now')) AS lease_qua_han FROM jobs GROUP BY 1;
SELECT severity,component,COUNT(*) FROM incidents WHERE resolved_at IS NULL GROUP BY 1,2;
SELECT is_demo,COUNT(*) n,SUM(valid_until < datetime('now')) het_han FROM listings GROUP BY 1;
SELECT COUNT(*) FROM assets a LEFT JOIN asset_rights r ON r.asset_id=a.asset_id WHERE r.asset_id IS NULL;
SELECT COALESCE(SUM(cost_vnd),0) FROM budget_ledger;
SELECT content_hash,COUNT(*) FROM content_versions GROUP BY 1 HAVING COUNT(*)>1;
SELECT name FROM sqlite_master WHERE type='table';
```
(Nếu tên cột lệch với DB thật thì đọc `lib/db.js` rồi sửa truy vấn; ghi rõ.) Với mỗi bảng 0 dòng, ghi "chưa từng dùng". Kết quả → `docs/KIEM_TOAN_DB.md`: bảng số liệu + 5 phát hiện quan trọng nhất + đề xuất sửa. Không ghi vào DB gốc.
