-- Dữ liệu thử xét lên lớp: năm học 2025–2026 đã chốt với lớp 10A1 đủ điểm cả năm (chỉ dùng cho tssis_dev).
-- Chạy MỘT lần, sau seeds/admin-demo.sql. Họ tên, email đều là dữ liệu giả lập.
--   hs201: đạt lớp 10 năm trước, năm nay học 11A1.
--   hs202: đang học 10A4, mới nhập một phần điểm học kỳ I nên chưa xét được.
--   hs203: năm trước chưa đạt nên ở lại, năm nay học 10A4.
--   hs204: đang học 10A4, đủ điểm và đạt cả hai kỳ năm nay, dùng để thử xét lên lớp 11 (không có tài khoản).
SET @nam = (SELECT MaNamHoc FROM NAMHOC WHERE NamBatDau = 2026);
SET @hk1 = (SELECT MaHocKy FROM HOCKY WHERE MaNamHoc = @nam AND SoKy = 1);
SET @lop11 = (SELECT MaLop FROM LOP WHERE MaNamHoc = @nam AND TenLop = '11A1');
SET @lop10 = (SELECT MaLop FROM LOP WHERE MaNamHoc = @nam AND TenLop = '10A4');
SET @gv = (SELECT MaGiaoVien FROM GIAOVIEN WHERE Email = 'gv03@example.test');
START TRANSACTION;
-- Năm học trước, hai kỳ đã chốt theo điểm đạt hiện hành
INSERT INTO NAMHOC (NamBatDau, NgayBatDau, NgayKetThuc) VALUES (2025, '2025-09-05', '2026-05-31');
SET @truoc = LAST_INSERT_ID();
INSERT INTO HOCKY (MaNamHoc, SoKy, NgayBatDau, NgayKetThuc, DaChot, NguongMonKhiChot, NguongKyKhiChot, PhienBanThamSoKhiChot, NgayChot)
  SELECT @truoc, d.so, d.dau, d.cuoi, 1, t.DiemDatMon, t.DiemDatHocKy, t.PhienBan, d.cuoi
  FROM (SELECT 1 AS so, '2025-09-05' AS dau, '2026-01-15' AS cuoi UNION ALL SELECT 2, '2026-01-16', '2026-05-31') d
  JOIN THAMSO t ON t.Id = 1;
-- Kỳ đã chốt giữ công thức lúc chốt: khi đó chưa có điểm cuối kỳ
INSERT INTO LOAIDIEMHOCKY (MaHocKy, MaLoaiDiem, SoCot, HeSo)
  SELECT k.MaHocKy, l.MaLoaiDiem, IF(l.MaLoaiDiem = 'CUOIKY', 0, 1), l.HeSo FROM HOCKY k CROSS JOIN LOAIDIEM l WHERE k.MaNamHoc = @truoc;
INSERT INTO MONHOCKY (MaHocKy, MaMonHoc) SELECT k.MaHocKy, m.MaMonHoc FROM HOCKY k CROSS JOIN MONHOC m WHERE k.MaNamHoc = @truoc;
INSERT INTO LOP (MaKhoi, MaNamHoc, TenLop) SELECT MaKhoi, @truoc, '10A1' FROM KHOI WHERE TenKhoi = '10';
SET @lopcu = LAST_INSERT_ID();

INSERT INTO HOCSINH (HoTen, GioiTinh, NgaySinh, DiaChi, Email) VALUES
  ('Bùi Thảo Vy', 'Nữ', '2010-05-18', 'TP. Hồ Chí Minh', 'hs201@example.test'),
  ('Hồ Quốc Bảo', 'Nam', '2011-08-27', 'TP. Hồ Chí Minh', 'hs202@example.test'),
  ('Phan Đức Huy', 'Nam', '2010-12-03', 'TP. Hồ Chí Minh', 'hs203@example.test'),
  ('Ngô Khánh Ngân', 'Nữ', '2011-01-22', 'TP. Hồ Chí Minh', 'hs204@example.test');
INSERT INTO XEPLOP (MaHocSinh, MaHocKy, MaNamHoc, MaLop, XepLuc)
  SELECT h.MaHocSinh, k.MaHocKy, k.MaNamHoc,
    CASE WHEN k.MaNamHoc = @truoc THEN @lopcu WHEN h.Email = 'hs201@example.test' THEN @lop11 ELSE @lop10 END, UTC_TIMESTAMP(6)
  FROM HOCSINH h CROSS JOIN HOCKY k
  WHERE h.Email IN ('hs201@example.test', 'hs202@example.test', 'hs203@example.test', 'hs204@example.test')
    AND (k.MaNamHoc = @nam OR (k.MaNamHoc = @truoc AND h.Email IN ('hs201@example.test', 'hs203@example.test')));
INSERT INTO PHANCONGCHUNHIEM (MaLop, MaNamHoc, MaGiaoVien) VALUES (@lopcu, @truoc, @gv);

-- Bảng điểm mọi môn: 10A1 năm trước và 10A4 năm nay đủ hai kỳ, 11A1 năm nay mới có học kỳ I
INSERT INTO BANGDIEM (MaLop, MaNamHoc, MaHocKy, MaMonHoc)
  SELECT l.MaLop, l.MaNamHoc, s.MaHocKy, s.MaMonHoc FROM LOP l
  JOIN HOCKY k ON k.MaNamHoc = l.MaNamHoc JOIN MONHOCKY s ON s.MaHocKy = k.MaHocKy
  WHERE l.MaLop IN (@lopcu, @lop10) OR (l.MaLop = @lop11 AND k.MaHocKy = @hk1);
-- Điểm lệch nhẹ theo môn và học kỳ; hs203 năm trước dưới 5 nên chưa đạt, điểm năm nay chưa nhập
INSERT INTO CTBANGDIEMMON (MaBangDiem, MaHocSinh, MaHocKy, MaLop)
  SELECT b.MaBangDiem, h.MaHocSinh, b.MaHocKy, b.MaLop
  FROM BANGDIEM b JOIN HOCKY k ON k.MaHocKy = b.MaHocKy
  JOIN XEPLOP x ON x.MaLop = b.MaLop AND x.MaHocKy = b.MaHocKy
  JOIN HOCSINH h ON h.MaHocSinh = x.MaHocSinh
  WHERE b.MaLop IN (@lopcu, @lop10, @lop11) AND h.Email IN ('hs201@example.test', 'hs202@example.test', 'hs203@example.test', 'hs204@example.test')
    AND NOT (h.Email = 'hs203@example.test' AND b.MaNamHoc = @nam)
    AND (h.Email <> 'hs202@example.test' OR (k.SoKy = 1 AND b.MaMonHoc IN (SELECT MaMonHoc FROM MONHOC WHERE TenMonHoc IN ('Toán', 'Vật lí', 'Hóa học', 'Ngữ văn', 'Lịch sử'))));
INSERT INTO DIEMTHANHPHAN (MaBangDiem, MaHocSinh, MaLoaiDiem, Lan, Diem)
  SELECT c.MaBangDiem, c.MaHocSinh, l.MaLoaiDiem, 1,
    d.goc + IF(l.MaLoaiDiem = '1TIET', (b.MaMonHoc + k.SoKy) % 3, b.MaMonHoc % 4) * 0.5 + IF(k.SoKy = 2, 0.25, 0) - IF(b.MaNamHoc = @nam, 0.5, 0)
  FROM CTBANGDIEMMON c JOIN BANGDIEM b ON b.MaBangDiem = c.MaBangDiem JOIN HOCKY k ON k.MaHocKy = b.MaHocKy
  JOIN HOCSINH h ON h.MaHocSinh = c.MaHocSinh JOIN MONHOC m ON m.MaMonHoc = b.MaMonHoc
  JOIN (SELECT 'hs201@example.test' AS email, 7.50 AS goc UNION ALL SELECT 'hs202@example.test', 6.00
        UNION ALL SELECT 'hs203@example.test', 3.50 UNION ALL SELECT 'hs204@example.test', 7.00) d ON d.email = h.Email
  CROSS JOIN LOAIDIEM l
  WHERE NOT (l.MaLoaiDiem = 'CUOIKY' AND b.MaNamHoc = @truoc)
    -- hs202: môn Lịch sử mới có điểm 15 phút
    AND NOT (h.Email = 'hs202@example.test' AND m.TenMonHoc = 'Lịch sử' AND l.MaLoaiDiem <> '15PHUT');
INSERT INTO TAIKHOAN (TenDangNhap, Email, VaiTro, MaHocSinh, BiKhoa)
  SELECT SUBSTRING_INDEX(Email, '@', 1), Email, 'STUDENT', MaHocSinh, 1 FROM HOCSINH
  WHERE Email IN ('hs201@example.test', 'hs202@example.test', 'hs203@example.test');
COMMIT;
