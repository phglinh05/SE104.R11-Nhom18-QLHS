-- Dữ liệu thử cho phân hệ Admin (chỉ dùng cho tssis_dev, KHÔNG dùng cho bản triển khai thật).
-- Chạy sau migration và seeds/reference.sql, bằng user migration. Họ tên, email đều là dữ liệu giả lập.
INSERT INTO NAMHOC (NamBatDau, NgayBatDau, NgayKetThuc) VALUES (2026, '2026-09-05', '2027-05-31');
SET @nam = LAST_INSERT_ID();
INSERT INTO HOCKY (MaNamHoc, SoKy, NgayBatDau, NgayKetThuc) VALUES (@nam, 1, '2026-09-05', '2027-01-15');
SET @hk1 = LAST_INSERT_ID();
INSERT INTO HOCKY (MaNamHoc, SoKy, NgayBatDau, NgayKetThuc) VALUES (@nam, 2, '2027-01-16', '2027-05-31');
SET @hk2 = LAST_INSERT_ID();
INSERT INTO MONHOC (TenMonHoc) VALUES ('Toán'), ('Vật lí'), ('Hóa học'), ('Sinh học'), ('Lịch sử'), ('Địa lí'), ('Ngữ văn'), ('Đạo đức'), ('Thể dục');
INSERT INTO MONHOCKY (MaHocKy, MaMonHoc) SELECT @hk1, MaMonHoc FROM MONHOC;
INSERT INTO MONHOCKY (MaHocKy, MaMonHoc) SELECT @hk2, MaMonHoc FROM MONHOC;
-- QĐ2: khối 10 có 4 lớp, khối 11 có 3 lớp, khối 12 có 2 lớp
INSERT INTO LOP (MaKhoi, MaNamHoc, TenLop) SELECT k.MaKhoi, @nam, CONCAT(k.TenKhoi, 'A', s.so)
  FROM KHOI k JOIN (SELECT 1 AS so UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) s
  WHERE s.so <= CASE k.TenKhoi WHEN '10' THEN 4 WHEN '11' THEN 3 ELSE 2 END;
INSERT INTO GIAOVIEN (HoTen, Email) VALUES ('Nguyễn Minh An', 'gv01@example.test'), ('Trần Hồng Hà', 'gv02@example.test'), ('Lê Thanh Lan', 'gv03@example.test');
INSERT INTO HOCSINH (HoTen, GioiTinh, NgaySinh, DiaChi, Email) VALUES
  ('Nguyễn Gia An', 'Nữ', '2011-03-12', 'TP. Hồ Chí Minh', 'hs001@example.test'),
  ('Trần Minh Anh', 'Nam', '2011-06-02', 'TP. Hồ Chí Minh', 'hs002@example.test'),
  ('Lê Phương Chi', 'Nữ', '2011-09-21', 'TP. Hồ Chí Minh', 'hs003@example.test'),
  ('Phạm Bảo Khánh', 'Nam', '2010-01-15', 'TP. Hồ Chí Minh', 'hs004@example.test'),
  ('Võ Hoàng Linh', 'Nữ', '2010-04-08', 'TP. Hồ Chí Minh', 'hs005@example.test'),
  ('Đặng Ngọc Mai', 'Nữ', '2009-11-30', 'TP. Hồ Chí Minh', 'hs006@example.test');
INSERT INTO TAIKHOAN (TenDangNhap, Email, VaiTro, HoTenAdmin, BiKhoa) VALUES ('quantri', 'quantri@example.test', 'ADMIN', 'Quản trị viên', 1);
