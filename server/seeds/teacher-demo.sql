-- Dữ liệu thử cho phân hệ Giáo viên (chỉ dùng cho tssis_dev). Chạy MỘT lần, sau seeds/admin-demo.sql.
-- Yêu cầu: các lớp 10A1, 10A2 chưa xếp học sinh và chưa phân công. Tài khoản tạo ra đang khóa, chưa có mật khẩu:
-- cấp bằng server/mysql/set-password.js dev <gv01|gv02|hs001> --unlock.
SET @nam = (SELECT MaNamHoc FROM NAMHOC WHERE NamBatDau = 2026);
SET @hk1 = (SELECT MaHocKy FROM HOCKY WHERE MaNamHoc = @nam AND SoKy = 1);
SET @a1 = (SELECT MaLop FROM LOP WHERE MaNamHoc = @nam AND TenLop = '10A1');
SET @a2 = (SELECT MaLop FROM LOP WHERE MaNamHoc = @nam AND TenLop = '10A2');
SET @gv1 = (SELECT MaGiaoVien FROM GIAOVIEN WHERE Email = 'gv01@example.test');
SET @gv2 = (SELECT MaGiaoVien FROM GIAOVIEN WHERE Email = 'gv02@example.test');
SET @toan = (SELECT MaMonHoc FROM MONHOC WHERE TenMonHoc = 'Toán');
SET @van = (SELECT MaMonHoc FROM MONHOC WHERE TenMonHoc = 'Ngữ văn');
START TRANSACTION;
INSERT INTO XEPLOP (MaHocSinh, MaHocKy, MaNamHoc, MaLop, XepLuc)
  SELECT h.MaHocSinh, k.MaHocKy, @nam, IF(h.Email < 'hs005', @a1, @a2), UTC_TIMESTAMP(6)
  FROM HOCSINH h CROSS JOIN HOCKY k WHERE k.MaNamHoc = @nam AND h.Email IN
    ('hs001@example.test', 'hs002@example.test', 'hs003@example.test', 'hs004@example.test', 'hs005@example.test', 'hs006@example.test');
INSERT INTO PHANCONGCHUNHIEM (MaLop, MaNamHoc, MaGiaoVien) VALUES (@a1, @nam, @gv1), (@a2, @nam, @gv2);
INSERT INTO PHANCONGGIANGDAY (MaLop, MaHocKy, MaMonHoc, MaNamHoc, MaGiaoVien)
  SELECT l.MaLop, k.MaHocKy, m.MaMonHoc, @nam, IF(m.MaMonHoc = @toan, @gv1, @gv2)
  FROM LOP l CROSS JOIN HOCKY k CROSS JOIN MONHOC m
  WHERE l.MaLop IN (@a1, @a2) AND k.MaNamHoc = @nam AND (m.MaMonHoc = @toan OR (m.MaMonHoc = @van AND l.MaLop = @a1));
-- Một bảng điểm dở dang: có điểm 0, có ô trống, có học sinh chưa nhập
INSERT INTO BANGDIEM (MaLop, MaNamHoc, MaHocKy, MaMonHoc) VALUES (@a1, @nam, @hk1, @toan);
INSERT INTO CTBANGDIEMMON (MaBangDiem, MaHocSinh, MaHocKy, MaLop)
  SELECT b.MaBangDiem, h.MaHocSinh, @hk1, @a1 FROM BANGDIEM b
  JOIN HOCSINH h ON h.Email IN ('hs001@example.test', 'hs002@example.test', 'hs003@example.test')
  WHERE b.MaLop = @a1 AND b.MaHocKy = @hk1 AND b.MaMonHoc = @toan;
INSERT INTO DIEMTHANHPHAN (MaBangDiem, MaHocSinh, MaLoaiDiem, Lan, Diem)
  SELECT b.MaBangDiem, h.MaHocSinh, d.loai, 1, d.diem FROM BANGDIEM b
  JOIN (SELECT 'hs001@example.test' AS email, '15PHUT' AS loai, 8.00 AS diem UNION ALL SELECT 'hs001@example.test', '1TIET', 7.50
        UNION ALL SELECT 'hs002@example.test', '15PHUT', 0.00 UNION ALL SELECT 'hs002@example.test', '1TIET', 6.00
        UNION ALL SELECT 'hs003@example.test', '15PHUT', 9.00) d
  JOIN HOCSINH h ON h.Email = d.email
  WHERE b.MaLop = @a1 AND b.MaHocKy = @hk1 AND b.MaMonHoc = @toan;
INSERT INTO TAIKHOAN (TenDangNhap, Email, VaiTro, MaGiaoVien, BiKhoa) VALUES
  ('gv01', 'gv01@example.test', 'TEACHER', @gv1, 1), ('gv02', 'gv02@example.test', 'TEACHER', @gv2, 1);
INSERT INTO TAIKHOAN (TenDangNhap, Email, VaiTro, MaHocSinh, BiKhoa)
  SELECT 'hs001', Email, 'STUDENT', MaHocSinh, 1 FROM HOCSINH WHERE Email = 'hs001@example.test';
COMMIT;
