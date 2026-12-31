-- Dữ liệu thử đủ điểm cho cả 3 khối: mỗi lớp của năm học 2026–2027 có ít nhất 5 học sinh, đủ điểm hai học kỳ
-- (chỉ dùng cho tssis_dev). Chạy MỘT lần, sau seeds/promotion-demo.sql. Họ tên, email đều là dữ liệu giả lập.
-- Điểm đã có được giữ nguyên, chỉ bổ sung ô còn trống. Riêng hs202 vẫn thiếu điểm để thử trạng thái "Chưa đủ điểm".
SET @nam = (SELECT MaNamHoc FROM NAMHOC WHERE NamBatDau = 2026);
START TRANSACTION;
INSERT INTO HOCSINH (HoTen, GioiTinh, NgaySinh, DiaChi, Email) VALUES
  ('Nguyễn Khánh Vân', 'Nữ', '2011-01-01', 'TP. Hồ Chí Minh', 'hs301@example.test'),
  ('Huỳnh Quang Huy', 'Nam', '2011-02-08', 'TP. Hồ Chí Minh', 'hs302@example.test'),
  ('Lý Thanh Trúc', 'Nữ', '2011-03-15', 'TP. Hồ Chí Minh', 'hs303@example.test'),
  ('Phạm Anh Khoa', 'Nam', '2011-04-22', 'TP. Hồ Chí Minh', 'hs304@example.test'),
  ('Bùi Mỹ Duyên', 'Nữ', '2011-05-02', 'TP. Hồ Chí Minh', 'hs305@example.test'),
  ('Trần Tuấn Kiệt', 'Nam', '2011-06-09', 'TP. Hồ Chí Minh', 'hs306@example.test'),
  ('Vũ Ngọc Hân', 'Nữ', '2011-07-16', 'TP. Hồ Chí Minh', 'hs307@example.test'),
  ('Dương Minh Khôi', 'Nam', '2011-08-23', 'TP. Hồ Chí Minh', 'hs308@example.test'),
  ('Hoàng Tường Vi', 'Nữ', '2011-09-03', 'TP. Hồ Chí Minh', 'hs309@example.test'),
  ('Đinh Gia Bảo', 'Nam', '2011-10-10', 'TP. Hồ Chí Minh', 'hs310@example.test'),
  ('Lê Hải Yến', 'Nữ', '2011-11-17', 'TP. Hồ Chí Minh', 'hs311@example.test'),
  ('Đỗ Hữu Phước', 'Nam', '2010-12-24', 'TP. Hồ Chí Minh', 'hs312@example.test'),
  ('Nguyễn Minh Thư', 'Nữ', '2010-01-04', 'TP. Hồ Chí Minh', 'hs313@example.test'),
  ('Huỳnh Nhật Minh', 'Nam', '2010-02-11', 'TP. Hồ Chí Minh', 'hs314@example.test'),
  ('Lý Bích Ngọc', 'Nữ', '2010-03-18', 'TP. Hồ Chí Minh', 'hs315@example.test'),
  ('Phạm Đăng Khoa', 'Nam', '2010-04-25', 'TP. Hồ Chí Minh', 'hs316@example.test'),
  ('Bùi Quỳnh Như', 'Nữ', '2010-05-05', 'TP. Hồ Chí Minh', 'hs317@example.test'),
  ('Trần Thành Đạt', 'Nam', '2010-06-12', 'TP. Hồ Chí Minh', 'hs318@example.test'),
  ('Vũ Thu Hà', 'Nữ', '2010-07-19', 'TP. Hồ Chí Minh', 'hs319@example.test'),
  ('Dương Trung Kiên', 'Nam', '2010-08-26', 'TP. Hồ Chí Minh', 'hs320@example.test'),
  ('Hoàng Phương Thảo', 'Nữ', '2010-09-06', 'TP. Hồ Chí Minh', 'hs321@example.test'),
  ('Đinh Hoàng Long', 'Nam', '2010-10-13', 'TP. Hồ Chí Minh', 'hs322@example.test'),
  ('Lê Diễm My', 'Nữ', '2010-11-20', 'TP. Hồ Chí Minh', 'hs323@example.test'),
  ('Đỗ Quốc Việt', 'Nam', '2010-12-27', 'TP. Hồ Chí Minh', 'hs324@example.test'),
  ('Nguyễn Lan Anh', 'Nữ', '2010-01-07', 'TP. Hồ Chí Minh', 'hs325@example.test'),
  ('Huỳnh Đức Anh', 'Nam', '2009-02-14', 'TP. Hồ Chí Minh', 'hs326@example.test'),
  ('Lý Gia Hân', 'Nữ', '2009-03-21', 'TP. Hồ Chí Minh', 'hs327@example.test'),
  ('Phạm Hải Đăng', 'Nam', '2009-04-01', 'TP. Hồ Chí Minh', 'hs328@example.test'),
  ('Bùi Kim Ngân', 'Nữ', '2009-05-08', 'TP. Hồ Chí Minh', 'hs329@example.test'),
  ('Trần Phúc Thịnh', 'Nam', '2009-06-15', 'TP. Hồ Chí Minh', 'hs330@example.test'),
  ('Vũ Hoài An', 'Nữ', '2009-07-22', 'TP. Hồ Chí Minh', 'hs331@example.test'),
  ('Dương Tấn Phát', 'Nam', '2009-08-02', 'TP. Hồ Chí Minh', 'hs332@example.test');
INSERT INTO XEPLOP (MaHocSinh, MaHocKy, MaNamHoc, MaLop, XepLuc)
  SELECT h.MaHocSinh, k.MaHocKy, @nam, l.MaLop, UTC_TIMESTAMP(6)
  FROM (SELECT '10A1' AS lop, 'hs301' AS tu, 'hs301' AS den
        UNION ALL SELECT '10A2', 'hs302', 'hs304'
        UNION ALL SELECT '10A3', 'hs305', 'hs309'
        UNION ALL SELECT '10A4', 'hs310', 'hs311'
        UNION ALL SELECT '11A1', 'hs312', 'hs315'
        UNION ALL SELECT '11A2', 'hs316', 'hs320'
        UNION ALL SELECT '11A3', 'hs321', 'hs325'
        UNION ALL SELECT '12A1', 'hs326', 'hs327'
        UNION ALL SELECT '12A2', 'hs328', 'hs332') t
  JOIN HOCSINH h ON h.Email BETWEEN CONCAT(t.tu, '@example.test') AND CONCAT(t.den, '@example.test')
  JOIN LOP l ON l.MaNamHoc = @nam AND l.TenLop = t.lop JOIN HOCKY k ON k.MaNamHoc = @nam;

INSERT INTO BANGDIEM (MaLop, MaNamHoc, MaHocKy, MaMonHoc)
  SELECT l.MaLop, @nam, s.MaHocKy, s.MaMonHoc FROM LOP l JOIN HOCKY k ON k.MaNamHoc = l.MaNamHoc JOIN MONHOCKY s ON s.MaHocKy = k.MaHocKy
  LEFT JOIN BANGDIEM b ON b.MaLop = l.MaLop AND b.MaHocKy = s.MaHocKy AND b.MaMonHoc = s.MaMonHoc
  WHERE l.MaNamHoc = @nam AND b.MaBangDiem IS NULL;
INSERT INTO CTBANGDIEMMON (MaBangDiem, MaHocSinh, MaHocKy, MaLop)
  SELECT b.MaBangDiem, x.MaHocSinh, b.MaHocKy, b.MaLop
  FROM XEPLOP x JOIN BANGDIEM b ON b.MaLop = x.MaLop AND b.MaHocKy = x.MaHocKy JOIN HOCSINH h ON h.MaHocSinh = x.MaHocSinh
  LEFT JOIN CTBANGDIEMMON d ON d.MaBangDiem = b.MaBangDiem AND d.MaHocSinh = x.MaHocSinh
  WHERE x.MaNamHoc = @nam AND d.MaHocSinh IS NULL AND h.Email <> 'hs202@example.test';
-- Mức điểm theo mã học sinh (cứ 6 em có 1 em dưới 5), lệch nhẹ theo môn, loại điểm và học kỳ
INSERT INTO DIEMTHANHPHAN (MaBangDiem, MaHocSinh, MaLoaiDiem, Lan, Diem)
  SELECT c.MaBangDiem, c.MaHocSinh, l.MaLoaiDiem, 1,
    m.muc + ((b.MaMonHoc * l.ThuTu + c.MaHocSinh + k.SoKy) % 3) * 0.5 + IF(k.SoKy = 2, 0.25, 0)
  FROM CTBANGDIEMMON c JOIN BANGDIEM b ON b.MaBangDiem = c.MaBangDiem JOIN HOCKY k ON k.MaHocKy = b.MaHocKy
  JOIN HOCSINH h ON h.MaHocSinh = c.MaHocSinh CROSS JOIN LOAIDIEM l
  JOIN (SELECT 0 AS du, 6.00 AS muc UNION ALL SELECT 1, 7.50 UNION ALL SELECT 2, 6.50 UNION ALL SELECT 3, 8.25
        UNION ALL SELECT 4, 5.25 UNION ALL SELECT 5, 3.50) m ON m.du = c.MaHocSinh % 6
  LEFT JOIN DIEMTHANHPHAN d ON d.MaBangDiem = c.MaBangDiem AND d.MaHocSinh = c.MaHocSinh AND d.MaLoaiDiem = l.MaLoaiDiem AND d.Lan = 1
  WHERE b.MaNamHoc = @nam AND d.Lan IS NULL AND h.Email <> 'hs202@example.test';
COMMIT;
