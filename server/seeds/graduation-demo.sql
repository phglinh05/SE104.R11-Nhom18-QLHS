-- Dữ liệu thử lớp 12A1 đủ điểm cả năm để thử chốt học kỳ và xác nhận tốt nghiệp (chỉ dùng cho tssis_dev).
-- Chạy MỘT lần, sau seeds/admin-demo.sql. Họ tên, email đều là dữ liệu giả lập.
SET @nam = (SELECT MaNamHoc FROM NAMHOC WHERE NamBatDau = 2026);
SET @lop = (SELECT MaLop FROM LOP WHERE MaNamHoc = @nam AND TenLop = '12A1');
START TRANSACTION;
INSERT INTO HOCSINH (HoTen, GioiTinh, NgaySinh, DiaChi, Email) VALUES
  ('Trịnh Khối Nguyên', 'Nam', '2009-02-14', 'TP. Hồ Chí Minh', 'hs101@example.test'),
  ('Mai Sát Ngưỡng', 'Nữ', '2009-07-05', 'TP. Hồ Chí Minh', 'hs102@example.test'),
  ('Đỗ Chưa Đạt', 'Nam', '2009-10-19', 'TP. Hồ Chí Minh', 'hs103@example.test');
INSERT INTO XEPLOP (MaHocSinh, MaHocKy, MaNamHoc, MaLop, XepLuc)
  SELECT h.MaHocSinh, k.MaHocKy, @nam, @lop, UTC_TIMESTAMP(6) FROM HOCSINH h CROSS JOIN HOCKY k
  WHERE k.MaNamHoc = @nam AND h.Email IN ('hs101@example.test', 'hs102@example.test', 'hs103@example.test');
INSERT INTO BANGDIEM (MaLop, MaNamHoc, MaHocKy, MaMonHoc)
  SELECT @lop, @nam, s.MaHocKy, s.MaMonHoc FROM MONHOCKY s JOIN HOCKY k ON k.MaHocKy = s.MaHocKy WHERE k.MaNamHoc = @nam;
-- 4,99 và 5,00 cho trung bình 4,9967, làm tròn thành 5 nên đạt
INSERT INTO CTBANGDIEMMON (MaBangDiem, MaHocSinh, MaHocKy, MaLop, Diem15Phut, Diem1Tiet)
  SELECT b.MaBangDiem, h.MaHocSinh, b.MaHocKy, @lop, d.d15, d.d1t FROM BANGDIEM b
  CROSS JOIN (SELECT 'hs101@example.test' AS email, 8.00 AS d15, 7.50 AS d1t UNION ALL SELECT 'hs102@example.test', 4.99, 5.00
        UNION ALL SELECT 'hs103@example.test', 4.00, 4.50) d
  JOIN HOCSINH h ON h.Email = d.email
  WHERE b.MaLop = @lop;
INSERT INTO TAIKHOAN (TenDangNhap, Email, VaiTro, MaHocSinh, BiKhoa)
  SELECT 'hs101', Email, 'STUDENT', MaHocSinh, 1 FROM HOCSINH WHERE Email = 'hs101@example.test';
COMMIT;
