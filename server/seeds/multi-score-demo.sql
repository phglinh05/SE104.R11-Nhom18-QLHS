-- Dữ liệu thử nhiều cột điểm: đặt điểm 15 phút 3 cột rồi bổ sung cột còn trống cho học sinh đã có điểm 15 phút ở cột 1
-- (chỉ dùng cho tssis_dev). Chạy sau khi có migration 010. Học kỳ đã chốt không bị ảnh hưởng.
START TRANSACTION;
UPDATE LOAIDIEM SET SoCot = GREATEST(SoCot, 3) WHERE MaLoaiDiem = '15PHUT';
UPDATE THAMSO SET PhienBan = PhienBan + 1 WHERE Id = 1;
INSERT INTO DIEMTHANHPHAN (MaBangDiem, MaHocSinh, MaLoaiDiem, Lan, Diem)
  SELECT d.MaBangDiem, d.MaHocSinh, '15PHUT', n.Lan, LEAST(10, GREATEST(0, d.Diem + (CAST((d.MaHocSinh + d.MaBangDiem + n.Lan) % 3 AS SIGNED) - 1) * 0.5))
  FROM DIEMTHANHPHAN d JOIN BANGDIEM b ON b.MaBangDiem = d.MaBangDiem CROSS JOIN (SELECT 2 AS Lan UNION ALL SELECT 3) n
  LEFT JOIN DIEMTHANHPHAN c ON c.MaBangDiem = d.MaBangDiem AND c.MaHocSinh = d.MaHocSinh AND c.MaLoaiDiem = '15PHUT' AND c.Lan = n.Lan
  LEFT JOIN LOAIDIEMHOCKY k ON k.MaHocKy = b.MaHocKy AND k.MaLoaiDiem = '15PHUT'
  WHERE d.MaLoaiDiem = '15PHUT' AND d.Lan = 1 AND c.Lan IS NULL AND k.MaHocKy IS NULL;
UPDATE BANGDIEM b SET b.PhienBan = b.PhienBan + 1 WHERE NOT EXISTS (SELECT 1 FROM LOAIDIEMHOCKY k WHERE k.MaHocKy = b.MaHocKy);
COMMIT;
