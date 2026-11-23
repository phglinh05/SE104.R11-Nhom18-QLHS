-- =====================================================
-- SEED.SQL
-- Du lieu khoi tao va du lieu thu cho CSDL QLHS
--
-- LUU Y:
-- 30 hoc sinh ben duoi la DU LIEU GIA LAP,
-- chi dung de kiem thu va minh hoa.
--
-- Chay database.sql truoc khi chay file nay.
-- File nay danh cho database moi, chua co du lieu.
-- =====================================================

USE QLHS;

SET NAMES utf8mb4;
START TRANSACTION;

-- 1. THAM SO MAC DINH
-- Cong thuc tinh diem do chuong trinh xu ly:
-- (Diem15Phut + 2 * Diem1Tiet) / 3

INSERT INTO THAMSO (
    TuoiToiThieu,
    TuoiToiDa,
    SiSoToiDa,
    DiemDatMon,
    DiemDatHocKy
)
VALUES (15, 20, 40, 5, 5);


-- 2. BA KHOI

INSERT INTO KHOI (MaKhoi, TenKhoi) VALUES
(1, 'Khoi 10'),
(2, 'Khoi 11'),
(3, 'Khoi 12');


-- 3. CHIN LOP
-- Moi khoi co ba lop.

INSERT INTO LOP (MaLop, TenLop, MaKhoi, TrangThai) VALUES
(1, '10A1', 1, 'Dang hoc'),
(2, '10A2', 1, 'Dang hoc'),
(3, '10A3', 1, 'Dang hoc'),
(4, '11A1', 2, 'Dang hoc'),
(5, '11A2', 2, 'Dang hoc'),
(6, '11A3', 2, 'Dang hoc'),
(7, '12A1', 3, 'Dang hoc'),
(8, '12A2', 3, 'Dang hoc'),
(9, '12A3', 3, 'Dang hoc');


-- 4. MUOI MON HOC

INSERT INTO MONHOC (MaMonHoc, TenMonHoc, TrangThai) VALUES
(1, 'Toan', 'Dang day'),
(2, 'Ngu Van', 'Dang day'),
(3, 'Tieng Anh', 'Dang day'),
(4, 'Vat Ly', 'Dang day'),
(5, 'Hoa Hoc', 'Dang day'),
(6, 'Sinh Hoc', 'Dang day'),
(7, 'Lich Su', 'Dang day'),
(8, 'Dia Ly', 'Dang day'),
(9, 'Tin Hoc', 'Dang day'),
(10, 'Giao Duc Cong Dan', 'Dang day');


-- 5. HAI HOC KY

INSERT INTO HOCKY (MaHocKy, TenHocKy) VALUES
(1, 'Hoc ky 1'),
(2, 'Hoc ky 2');


-- 6. BA MUOI HOC SINH GIA LAP
-- Moi lop co 3 hoc sinh.
-- Cac lop 12A1, 12A2, 12A3 co 4 hoc sinh.
-- Tat ca thong tin hoc sinh deu la du lieu thu.

INSERT INTO HOCSINH (
    MaHocSinh,
    HoTen,
    GioiTinh,
    NgaySinh,
    DiaChi,
    Email,
    MaLop
)
VALUES
(1, 'Nguyen Minh Anh', 'Nu', '2009-03-12', 'TP Ho Chi Minh', 'hs001@example.com', 1),
(2, 'Tran Quoc Bao', 'Nam', '2009-07-21', 'TP Ho Chi Minh', 'hs002@example.com', 1),
(3, 'Le Thuy Chi', 'Nu', '2009-11-05', 'TP Ho Chi Minh', 'hs003@example.com', 1),

(4, 'Pham Gia Han', 'Nu', '2009-02-18', 'TP Ho Chi Minh', 'hs004@example.com', 2),
(5, 'Vo Duc Huy', 'Nam', '2009-06-09', 'TP Ho Chi Minh', 'hs005@example.com', 2),
(6, 'Dang Ngoc Khanh', 'Nu', '2009-09-27', 'TP Ho Chi Minh', 'hs006@example.com', 2),

(7, 'Bui Thanh Lam', 'Nam', '2009-01-14', 'TP Ho Chi Minh', 'hs007@example.com', 3),
(8, 'Hoang Bao Ngoc', 'Nu', '2009-04-30', 'TP Ho Chi Minh', 'hs008@example.com', 3),
(9, 'Do Tuan Kiet', 'Nam', '2009-12-02', 'TP Ho Chi Minh', 'hs009@example.com', 3),

(10, 'Nguyen Ha My', 'Nu', '2008-03-16', 'TP Ho Chi Minh', 'hs010@example.com', 4),
(11, 'Tran Minh Quan', 'Nam', '2008-08-11', 'TP Ho Chi Minh', 'hs011@example.com', 4),
(12, 'Le Phuong Thao', 'Nu', '2008-10-23', 'TP Ho Chi Minh', 'hs012@example.com', 4),

(13, 'Pham Hoang Long', 'Nam', '2008-02-07', 'TP Ho Chi Minh', 'hs013@example.com', 5),
(14, 'Vo Khanh Linh', 'Nu', '2008-05-19', 'TP Ho Chi Minh', 'hs014@example.com', 5),
(15, 'Dang Tien Dat', 'Nam', '2008-09-08', 'TP Ho Chi Minh', 'hs015@example.com', 5),

(16, 'Bui Ngoc Diep', 'Nu', '2008-01-25', 'TP Ho Chi Minh', 'hs016@example.com', 6),
(17, 'Hoang Anh Tuan', 'Nam', '2008-06-14', 'TP Ho Chi Minh', 'hs017@example.com', 6),
(18, 'Do Minh Thu', 'Nu', '2008-11-29', 'TP Ho Chi Minh', 'hs018@example.com', 6),

(19, 'Nguyen Bao Tram', 'Nu', '2007-03-03', 'TP Ho Chi Minh', 'hs019@example.com', 7),
(20, 'Tran Duc Phuc', 'Nam', '2007-07-17', 'TP Ho Chi Minh', 'hs020@example.com', 7),
(21, 'Le Thanh Nhan', 'Nam', '2007-10-06', 'TP Ho Chi Minh', 'hs021@example.com', 7),
(22, 'Pham Yen Nhi', 'Nu', '2007-12-20', 'TP Ho Chi Minh', 'hs022@example.com', 7),

(23, 'Vo Minh Chau', 'Nu', '2007-02-13', 'TP Ho Chi Minh', 'hs023@example.com', 8),
(24, 'Dang Quoc Viet', 'Nam', '2007-05-28', 'TP Ho Chi Minh', 'hs024@example.com', 8),
(25, 'Bui Thien An', 'Nam', '2007-08-15', 'TP Ho Chi Minh', 'hs025@example.com', 8),
(26, 'Hoang Ngoc Mai', 'Nu', '2007-11-09', 'TP Ho Chi Minh', 'hs026@example.com', 8),

(27, 'Do Gia Bao', 'Nam', '2007-01-31', 'TP Ho Chi Minh', 'hs027@example.com', 9),
(28, 'Nguyen Thu Ha', 'Nu', '2007-04-22', 'TP Ho Chi Minh', 'hs028@example.com', 9),
(29, 'Tran Hoang Nam', 'Nam', '2007-09-12', 'TP Ho Chi Minh', 'hs029@example.com', 9),
(30, 'Le Khanh Vy', 'Nu', '2007-12-05', 'TP Ho Chi Minh', 'hs030@example.com', 9);

COMMIT;

-- KET THUC THEM DU LIEU THU