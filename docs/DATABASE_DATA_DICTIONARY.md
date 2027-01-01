# Từ điển dữ liệu Phase 12.2

Các kiểu, giá trị mặc định, khóa, CHECK và thứ tự index dưới đây được đọc trực tiếp từ MySQL 8.4.8 sau migration 010. Ví dụ là dữ liệu giả lập. FK dùng chính sách mặc định RESTRICT, riêng DIEMTHANHPHAN xóa theo CTBANGDIEMMON. Dấu — ở cột DEFAULT nghĩa là không có giá trị mặc định rõ ràng hoặc NULL ngầm theo nullable.

[Mô hình và quy tắc lịch sử](DATABASE_FOUNDATION.md)

## ERD vật lý

```mermaid
erDiagram
    LOP ||--o{ BANGDIEM : BANGDIEM_ibfk_1
    HOCKY ||--o{ BANGDIEM : BANGDIEM_ibfk_2
    MONHOCKY ||--o{ BANGDIEM : BANGDIEM_ibfk_3
    HOCKY ||--o{ BAOCAOTKHOCKY : BAOCAOTKHOCKY_ibfk_1
    TAIKHOAN ||--o{ BAOCAOTKHOCKY : BAOCAOTKHOCKY_ibfk_2
    HOCKY ||--o{ BAOCAOTKMON : BAOCAOTKMON_ibfk_1
    MONHOCKY ||--o{ BAOCAOTKMON : BAOCAOTKMON_ibfk_2
    TAIKHOAN ||--o{ BAOCAOTKMON : BAOCAOTKMON_ibfk_3
    BANGDIEM ||--o{ CTBANGDIEMMON : CTBANGDIEMMON_ibfk_1
    XEPLOP ||--o{ CTBANGDIEMMON : CTBANGDIEMMON_ibfk_2
    BAOCAOTKHOCKY ||--o{ CTBAOCAOTKHOCKY : CTBAOCAOTKHOCKY_ibfk_1
    LOP ||--o{ CTBAOCAOTKHOCKY : CTBAOCAOTKHOCKY_ibfk_2
    BAOCAOTKMON ||--o{ CTBAOCAOTKMON : CTBAOCAOTKMON_ibfk_1
    LOP ||--o{ CTBAOCAOTKMON : CTBAOCAOTKMON_ibfk_2
    CTBANGDIEMMON ||--o{ DIEMTHANHPHAN : DIEMTHANHPHAN_ibfk_1
    LOAIDIEM ||--o{ DIEMTHANHPHAN : DIEMTHANHPHAN_ibfk_2
    NAMHOC ||--o{ HOCKY : HOCKY_ibfk_1
    HOCKY ||--o{ LOAIDIEMHOCKY : LOAIDIEMHOCKY_ibfk_1
    LOAIDIEM ||--o{ LOAIDIEMHOCKY : LOAIDIEMHOCKY_ibfk_2
    KHOI ||--o{ LOP : LOP_ibfk_1
    NAMHOC ||--o{ LOP : LOP_ibfk_2
    HOCKY ||--o{ MONHOCKY : MONHOCKY_ibfk_1
    MONHOC ||--o{ MONHOCKY : MONHOCKY_ibfk_2
    TAIKHOAN o|--o{ NHATKYNGHIEPVU : NHATKYNGHIEPVU_ibfk_1
    LOP ||--o{ PHANCONGCHUNHIEM : PHANCONGCHUNHIEM_ibfk_1
    GIAOVIEN o|--o{ PHANCONGCHUNHIEM : PHANCONGCHUNHIEM_ibfk_2
    LOP ||--o{ PHANCONGGIANGDAY : PHANCONGGIANGDAY_ibfk_1
    HOCKY ||--o{ PHANCONGGIANGDAY : PHANCONGGIANGDAY_ibfk_2
    MONHOCKY ||--o{ PHANCONGGIANGDAY : PHANCONGGIANGDAY_ibfk_3
    GIAOVIEN o|--o{ PHANCONGGIANGDAY : PHANCONGGIANGDAY_ibfk_4
    GIAOVIEN ||--o{ QUYENGIAOVIEN : QUYENGIAOVIEN_ibfk_1
    LOP ||--o{ QUYENGIAOVIEN : QUYENGIAOVIEN_ibfk_2
    HOCKY ||--o{ QUYENGIAOVIEN : QUYENGIAOVIEN_ibfk_3
    MONHOCKY o|--o{ QUYENGIAOVIEN : QUYENGIAOVIEN_ibfk_4
    HOCSINH o|--o| TAIKHOAN : TAIKHOAN_ibfk_1
    GIAOVIEN o|--o| TAIKHOAN : TAIKHOAN_ibfk_2
    HOCSINH ||--o{ XEPLOP : XEPLOP_ibfk_1
    LOP ||--o{ XEPLOP : XEPLOP_ibfk_2
    HOCKY ||--o{ XEPLOP : XEPLOP_ibfk_3
    BANGDIEM {
        int MaBangDiem PK, UK
        int MaLop FK, UK
        int MaNamHoc FK
        int MaHocKy FK, UK
        int MaMonHoc FK, UK
        int PhienBan
    }
    BAOCAOTKHOCKY {
        int MaBaoCaoTKHocKy PK, UK
        int MaNamHoc FK, UK
        int MaHocKy FK
        int NguoiLap FK, UK
        datetime ThoiDiemLap
        varchar NhanNamHoc
        varchar NhanHocKy
        varchar NhanKhoiLoc
        decimal DiemDatMon
        decimal DiemDatHocKy
        json DanhMucMonSnapshot
        varchar PhienBanTinh
        varbinary KhoaYeuCau UK
        binary DauVanTay
    }
    BAOCAOTKMON {
        int MaBaoCaoTKMon PK, UK
        int MaNamHoc FK, UK
        int MaHocKy FK
        int MaMonHoc FK
        int NguoiLap FK, UK
        datetime ThoiDiemLap
        varchar NhanNamHoc
        varchar NhanHocKy
        varchar NhanKhoiLoc
        varchar TenMonSnapshot
        decimal DiemDatMon
        decimal DiemDatHocKy
        varchar PhienBanTinh
        varbinary KhoaYeuCau UK
        binary DauVanTay
    }
    CTBANGDIEMMON {
        int MaBangDiem PK, FK
        int MaHocSinh PK, FK
        int MaHocKy FK
        int MaLop FK
    }
    CTBAOCAOTKHOCKY {
        int MaBaoCaoTKHocKy PK, FK
        int MaLop PK, FK
        int MaNamHoc FK
        varchar TenLopSnapshot
        varchar NhanKhoiSnapshot
        smallint SiSo
        smallint SoLuongDat
        smallint SoLuongThieu
        decimal TiLe
    }
    CTBAOCAOTKMON {
        int MaBaoCaoTKMon PK, FK
        int MaLop PK, FK
        int MaNamHoc FK
        varchar TenLopSnapshot
        varchar NhanKhoiSnapshot
        smallint SiSo
        smallint SoLuongDat
        smallint SoLuongThieu
        decimal TiLe
    }
    DIEMTHANHPHAN {
        int MaBangDiem PK, FK
        int MaHocSinh PK, FK
        varchar MaLoaiDiem PK, FK
        tinyint Lan PK
        decimal Diem
    }
    GIAOVIEN {
        int MaGiaoVien PK
        varchar HoTen
        varchar Email
        varchar EmailChuan UK
        tinyint HoatDong
        int PhienBan
    }
    HOCKY {
        int MaHocKy PK, UK
        int MaNamHoc FK, UK
        tinyint SoKy UK
        date NgayBatDau
        date NgayKetThuc
        tinyint DaChot
        decimal NguongMonKhiChot
        decimal NguongKyKhiChot
        int PhienBanThamSoKhiChot
        date NgayChot
    }
    HOCSINH {
        int MaHocSinh PK
        varchar HoTen
        varchar GioiTinh
        date NgaySinh
        varchar DiaChi
        varchar Email
        int PhienBan
        date NgayNghi
        varchar LyDoNghi
        varchar GhiChuNghi
        date NgayTotNghiep
    }
    KHOI {
        int MaKhoi PK
        varchar TenKhoi UK
    }
    LOAIDIEM {
        varchar MaLoaiDiem PK
        varchar TenLoaiDiem UK
        tinyint ThuTu UK
        tinyint SoCot
        decimal HeSo
    }
    LOAIDIEMHOCKY {
        int MaHocKy PK, FK
        varchar MaLoaiDiem PK, FK
        tinyint SoCot
        decimal HeSo
    }
    LOP {
        int MaLop PK, UK
        int MaKhoi FK
        int MaNamHoc FK, UK
        varchar TenLop UK
        tinyint HoatDong
        int PhienBan
    }
    MONHOC {
        int MaMonHoc PK
        varchar TenMonHoc UK
        tinyint HoatDong
        int PhienBan
    }
    MONHOCKY {
        int MaHocKy PK, FK
        int MaMonHoc PK, FK
        tinyint TinhVaoTongKet
    }
    NAMHOC {
        int MaNamHoc PK
        smallint NamBatDau UK
        date NgayBatDau
        date NgayKetThuc
    }
    NHATKYNGHIEPVU {
        bigint MaSuKien PK
        int MaTaiKhoan FK
        varchar HanhDong
        varchar LoaiTaiNguyen
        varchar KhoaTaiNguyen
        varchar TuongQuan
        json Truoc
        json Sau
        datetime TaoLuc
    }
    PHANCONGCHUNHIEM {
        int MaLop PK, FK
        int MaNamHoc FK, UK
        int MaGiaoVien FK, UK
        int PhienBan
    }
    PHANCONGGIANGDAY {
        int MaLop PK, FK
        int MaHocKy PK, FK
        int MaMonHoc PK, FK
        int MaNamHoc FK
        int MaGiaoVien FK
        int PhienBan
    }
    QUYENGIAOVIEN {
        int MaQuyen PK
        int MaGiaoVien FK, UK
        int MaLop FK, UK
        int MaHocKy FK, UK
        int MaNamHoc FK
        int MaMonHoc FK
        varchar LoaiQuyen
        int KhoaMon UK
    }
    SCHEMA_MIGRATIONS {
        varchar version PK
        char checksum
        char schema_hash
        datetime applied_at
    }
    TAIKHOAN {
        int MaTaiKhoan PK
        varchar TenDangNhap
        varchar TenDangNhapChuan UK
        varchar Email
        varchar EmailChuan UK
        varchar VaiTro
        varchar HoTenAdmin
        int MaHocSinh FK, UK
        int MaGiaoVien FK, UK
        tinyint BiKhoa
        varchar PasswordHash
        datetime TaoLuc
        datetime CapNhatLuc
        int PhienBan
    }
    THAMSO {
        tinyint Id PK
        smallint TuoiToiThieu
        smallint TuoiToiDa
        smallint SiSoToiDa
        decimal DiemDatMon
        decimal DiemDatHocKy
        int PhienBan
        decimal DiemToiThieu
        decimal DiemToiDa
    }
    XEPLOP {
        int MaHocSinh PK, FK, UK
        int MaHocKy PK, FK, UK
        int MaNamHoc FK
        int MaLop FK, UK
        datetime XepLuc
    }
```

## BANGDIEM

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBangDiem | Định danh đầu bảng điểm | int unsigned | NO | auto_increment | UNIQUE MaBangDiem / PRIMARY KEY PRIMARY | 8 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY BANGDIEM_ibfk_1 → LOP.MaLop / UNIQUE MaBangDiem / UNIQUE MaLop | 42 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY BANGDIEM_ibfk_1 → LOP.MaNamHoc / FOREIGN KEY BANGDIEM_ibfk_2 → HOCKY.MaNamHoc | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY BANGDIEM_ibfk_2 → HOCKY.MaHocKy / FOREIGN KEY BANGDIEM_ibfk_3 → MONHOCKY.MaHocKy / UNIQUE MaBangDiem / UNIQUE MaLop | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaMonHoc | Định danh môn ổn định | int unsigned | NO | — | FOREIGN KEY BANGDIEM_ibfk_3 → MONHOCKY.MaMonHoc / UNIQUE MaLop | 5 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- UNIQUE/PK `MaBangDiem (MaBangDiem, MaHocKy, MaLop)`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- INDEX `MaHocKy_2 (MaHocKy, MaMonHoc)`
- UNIQUE/PK `MaLop (MaLop, MaHocKy, MaMonHoc)`
- INDEX `MaLop_2 (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaBangDiem)`

## BAOCAOTKHOCKY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBaoCaoTKHocKy | Định danh báo cáo tổng kết kỳ | int unsigned | NO | auto_increment | UNIQUE MaBaoCaoTKHocKy / PRIMARY KEY PRIMARY | 9 | Bất biến sau khi ghi · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY BAOCAOTKHOCKY_ibfk_1 → HOCKY.MaNamHoc / UNIQUE MaBaoCaoTKHocKy | 1 | Bất biến sau khi ghi · Nội bộ |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY BAOCAOTKHOCKY_ibfk_1 → HOCKY.MaHocKy | 2 | Bất biến sau khi ghi · Nội bộ |
| NguoiLap | Actor lập bản tổng kết | int unsigned | NO | — | FOREIGN KEY BAOCAOTKHOCKY_ibfk_2 → TAIKHOAN.MaTaiKhoan / UNIQUE NguoiLap | 7 | Bất biến sau khi ghi · Hạn chế |
| ThoiDiemLap | Thời gian tạo snapshot UTC | datetime(6) | NO | CURRENT_TIMESTAMP(6) DEFAULT_GENERATED | — | 2100-12-01 00:00:00 | Bất biến sau khi ghi · Nội bộ |
| NhanNamHoc | Nhãn năm học tại lúc lập | varchar(20) · utf8mb4_vi_0900_ai_ci | NO | — | — | 2100–2101 | Bất biến sau khi ghi · Nội bộ |
| NhanHocKy | Nhãn kỳ tại lúc lập | varchar(20) · utf8mb4_vi_0900_ai_ci | NO | — | — | Học kỳ I | Bất biến sau khi ghi · Nội bộ |
| NhanKhoiLoc | Bộ lọc khối tại lúc lập | varchar(10) · utf8mb4_vi_0900_ai_ci | YES | — | — | 10 | Bất biến sau khi ghi · Nội bộ |
| DiemDatMon | Ngưỡng môn | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Bất biến sau khi ghi · Nội bộ |
| DiemDatHocKy | Ngưỡng học kỳ | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Bất biến sau khi ghi · Nội bộ |
| DanhMucMonSnapshot | Danh mục được dùng khi tổng kết kỳ | json | NO | — | CHECK bên dưới | [{"id":1,"name":"Môn fixture"}] | Bất biến sau khi ghi · Nội bộ |
| PhienBanTinh | Phiên bản quy tắc tính báo cáo | varchar(24) · utf8mb4_vi_0900_ai_ci | NO | — | — | fixture-v1 | Bất biến sau khi ghi · Nội bộ |
| KhoaYeuCau | Khóa chống gửi lặp | varbinary(64) | NO | — | UNIQUE NguoiLap | report-request | Bất biến sau khi ghi · Nội bộ |
| DauVanTay | SHA-256 đầu vào chuẩn hóa do BUS cung cấp | binary(32) | NO | — | — | 32 byte | Bất biến sau khi ghi · Nội bộ |

- CHECK `((DiemDatMon between 0 and 10) and (DiemDatHocKy between 0 and 10))`
- CHECK `(json_type(DanhMucMonSnapshot) = _utf8mb4\'ARRAY\')`
- INDEX `ix_bctkhk_ky_thoidiem (MaHocKy, ThoiDiemLap, MaBaoCaoTKHocKy)`
- UNIQUE/PK `MaBaoCaoTKHocKy (MaBaoCaoTKHocKy, MaNamHoc)`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- UNIQUE/PK `NguoiLap (NguoiLap, KhoaYeuCau)`
- UNIQUE/PK `PRIMARY (MaBaoCaoTKHocKy)`

## BAOCAOTKMON

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBaoCaoTKMon | Định danh báo cáo tổng kết môn | int unsigned | NO | auto_increment | UNIQUE MaBaoCaoTKMon / PRIMARY KEY PRIMARY | 9 | Bất biến sau khi ghi · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY BAOCAOTKMON_ibfk_1 → HOCKY.MaNamHoc / UNIQUE MaBaoCaoTKMon | 1 | Bất biến sau khi ghi · Nội bộ |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY BAOCAOTKMON_ibfk_1 → HOCKY.MaHocKy / FOREIGN KEY BAOCAOTKMON_ibfk_2 → MONHOCKY.MaHocKy | 2 | Bất biến sau khi ghi · Nội bộ |
| MaMonHoc | Định danh môn ổn định | int unsigned | NO | — | FOREIGN KEY BAOCAOTKMON_ibfk_2 → MONHOCKY.MaMonHoc | 5 | Bất biến sau khi ghi · Nội bộ |
| NguoiLap | Actor lập bản tổng kết | int unsigned | NO | — | FOREIGN KEY BAOCAOTKMON_ibfk_3 → TAIKHOAN.MaTaiKhoan / UNIQUE NguoiLap | 7 | Bất biến sau khi ghi · Hạn chế |
| ThoiDiemLap | Thời gian tạo snapshot UTC | datetime(6) | NO | CURRENT_TIMESTAMP(6) DEFAULT_GENERATED | — | 2100-12-01 00:00:00 | Bất biến sau khi ghi · Nội bộ |
| NhanNamHoc | Nhãn năm học tại lúc lập | varchar(20) · utf8mb4_vi_0900_ai_ci | NO | — | — | 2100–2101 | Bất biến sau khi ghi · Nội bộ |
| NhanHocKy | Nhãn kỳ tại lúc lập | varchar(20) · utf8mb4_vi_0900_ai_ci | NO | — | — | Học kỳ I | Bất biến sau khi ghi · Nội bộ |
| NhanKhoiLoc | Bộ lọc khối tại lúc lập | varchar(10) · utf8mb4_vi_0900_ai_ci | YES | — | — | 10 | Bất biến sau khi ghi · Nội bộ |
| TenMonSnapshot | Tên môn cố định trong snapshot | varchar(80) · utf8mb4_vi_0900_ai_ci | NO | — | — | Môn fixture | Bất biến sau khi ghi · Nội bộ |
| DiemDatMon | Ngưỡng môn | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Bất biến sau khi ghi · Nội bộ |
| DiemDatHocKy | Ngưỡng học kỳ | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Bất biến sau khi ghi · Nội bộ |
| PhienBanTinh | Phiên bản quy tắc tính báo cáo | varchar(24) · utf8mb4_vi_0900_ai_ci | NO | — | — | fixture-v1 | Bất biến sau khi ghi · Nội bộ |
| KhoaYeuCau | Khóa chống gửi lặp | varbinary(64) | NO | — | UNIQUE NguoiLap | report-request | Bất biến sau khi ghi · Nội bộ |
| DauVanTay | SHA-256 đầu vào chuẩn hóa do BUS cung cấp | binary(32) | NO | — | — | 32 byte | Bất biến sau khi ghi · Nội bộ |

- CHECK `((DiemDatMon between 0 and 10) and (DiemDatHocKy between 0 and 10))`
- INDEX `ix_bctkm_ky_thoidiem (MaHocKy, ThoiDiemLap, MaBaoCaoTKMon)`
- UNIQUE/PK `MaBaoCaoTKMon (MaBaoCaoTKMon, MaNamHoc)`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- INDEX `MaHocKy_2 (MaHocKy, MaMonHoc)`
- UNIQUE/PK `NguoiLap (NguoiLap, KhoaYeuCau)`
- UNIQUE/PK `PRIMARY (MaBaoCaoTKMon)`

## CTBANGDIEMMON

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBangDiem | Định danh đầu bảng điểm | int unsigned | NO | — | FOREIGN KEY CTBANGDIEMMON_ibfk_1 → BANGDIEM.MaBangDiem / PRIMARY KEY PRIMARY | 8 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaHocSinh | Khóa hồ sơ học sinh ổn định | int unsigned | NO | — | FOREIGN KEY CTBANGDIEMMON_ibfk_2 → XEPLOP.MaHocSinh / PRIMARY KEY PRIMARY | 101 | Giữ phiên hoặc kỳ lịch sử · Hạn chế |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY CTBANGDIEMMON_ibfk_1 → BANGDIEM.MaHocKy / FOREIGN KEY CTBANGDIEMMON_ibfk_2 → XEPLOP.MaHocKy | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY CTBANGDIEMMON_ibfk_1 → BANGDIEM.MaLop / FOREIGN KEY CTBANGDIEMMON_ibfk_2 → XEPLOP.MaLop | 42 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- INDEX `MaBangDiem (MaBangDiem, MaHocKy, MaLop)`
- INDEX `MaHocSinh (MaHocSinh, MaHocKy, MaLop)`
- UNIQUE/PK `PRIMARY (MaBangDiem, MaHocSinh)`

## CTBAOCAOTKHOCKY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBaoCaoTKHocKy | Định danh báo cáo tổng kết kỳ | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKHOCKY_ibfk_1 → BAOCAOTKHOCKY.MaBaoCaoTKHocKy / PRIMARY KEY PRIMARY | 9 | Bất biến sau khi ghi · Nội bộ |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKHOCKY_ibfk_2 → LOP.MaLop / PRIMARY KEY PRIMARY | 42 | Bất biến sau khi ghi · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKHOCKY_ibfk_1 → BAOCAOTKHOCKY.MaNamHoc / FOREIGN KEY CTBAOCAOTKHOCKY_ibfk_2 → LOP.MaNamHoc | 1 | Bất biến sau khi ghi · Nội bộ |
| TenLopSnapshot | Nhãn lớp lúc lập | varchar(30) · utf8mb4_vi_0900_ai_ci | NO | — | — | 10A1 | Bất biến sau khi ghi · Nội bộ |
| NhanKhoiSnapshot | Nhãn khối lúc lập | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | — | 10 | Bất biến sau khi ghi · Nội bộ |
| SiSo | Mẫu số tính tỷ lệ | smallint unsigned | NO | — | CHECK bên dưới | 40 | Bất biến sau khi ghi · Nội bộ |
| SoLuongDat | Số học sinh đạt | smallint unsigned | NO | — | CHECK bên dưới | 30 | Bất biến sau khi ghi · Nội bộ |
| SoLuongThieu | Số học sinh thiếu điểm | smallint unsigned | NO | — | CHECK bên dưới | 2 | Bất biến sau khi ghi · Nội bộ |
| TiLe | Tỷ lệ đạt, NULL khi lớp rỗng | decimal(5,2) | YES | — | CHECK bên dưới | 75.00 | Bất biến sau khi ghi · Nội bộ |

- CHECK `((SiSo = 0) or ((TiLe * 100) = (((20000 * SoLuongDat) + SiSo) DIV nullif((2 * SiSo),0))))`
- CHECK `((SoLuongDat + SoLuongThieu) <= SiSo)`
- CHECK `(((SiSo = 0) and (TiLe is null)) or ((SiSo > 0) and (TiLe is not null) and (TiLe between 0 and 100)))`
- INDEX `MaBaoCaoTKHocKy (MaBaoCaoTKHocKy, MaNamHoc)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaBaoCaoTKHocKy, MaLop)`

## CTBAOCAOTKMON

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBaoCaoTKMon | Định danh báo cáo tổng kết môn | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKMON_ibfk_1 → BAOCAOTKMON.MaBaoCaoTKMon / PRIMARY KEY PRIMARY | 9 | Bất biến sau khi ghi · Nội bộ |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKMON_ibfk_2 → LOP.MaLop / PRIMARY KEY PRIMARY | 42 | Bất biến sau khi ghi · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY CTBAOCAOTKMON_ibfk_1 → BAOCAOTKMON.MaNamHoc / FOREIGN KEY CTBAOCAOTKMON_ibfk_2 → LOP.MaNamHoc | 1 | Bất biến sau khi ghi · Nội bộ |
| TenLopSnapshot | Nhãn lớp lúc lập | varchar(30) · utf8mb4_vi_0900_ai_ci | NO | — | — | 10A1 | Bất biến sau khi ghi · Nội bộ |
| NhanKhoiSnapshot | Nhãn khối lúc lập | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | — | 10 | Bất biến sau khi ghi · Nội bộ |
| SiSo | Mẫu số tính tỷ lệ | smallint unsigned | NO | — | CHECK bên dưới | 40 | Bất biến sau khi ghi · Nội bộ |
| SoLuongDat | Số học sinh đạt | smallint unsigned | NO | — | CHECK bên dưới | 30 | Bất biến sau khi ghi · Nội bộ |
| SoLuongThieu | Số học sinh thiếu điểm | smallint unsigned | NO | — | CHECK bên dưới | 2 | Bất biến sau khi ghi · Nội bộ |
| TiLe | Tỷ lệ đạt, NULL khi lớp rỗng | decimal(5,2) | YES | — | CHECK bên dưới | 75.00 | Bất biến sau khi ghi · Nội bộ |

- CHECK `((SiSo = 0) or ((TiLe * 100) = (((20000 * SoLuongDat) + SiSo) DIV nullif((2 * SiSo),0))))`
- CHECK `((SoLuongDat + SoLuongThieu) <= SiSo)`
- CHECK `(((SiSo = 0) and (TiLe is null)) or ((SiSo > 0) and (TiLe is not null) and (TiLe between 0 and 100)))`
- INDEX `MaBaoCaoTKMon (MaBaoCaoTKMon, MaNamHoc)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaBaoCaoTKMon, MaLop)`

## DIEMTHANHPHAN

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaBangDiem | Định danh đầu bảng điểm | int unsigned | NO | — | FOREIGN KEY DIEMTHANHPHAN_ibfk_1 → CTBANGDIEMMON.MaBangDiem / PRIMARY KEY PRIMARY | 8 | Giữ định danh đã tham chiếu · Nội bộ |
| MaHocSinh | Khóa hồ sơ học sinh ổn định | int unsigned | NO | — | FOREIGN KEY DIEMTHANHPHAN_ibfk_1 → CTBANGDIEMMON.MaHocSinh / PRIMARY KEY PRIMARY | 101 | Giữ định danh đã tham chiếu · Hạn chế |
| MaLoaiDiem | Mã loại điểm | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | FOREIGN KEY DIEMTHANHPHAN_ibfk_2 → LOAIDIEM.MaLoaiDiem / PRIMARY KEY PRIMARY | 15PHUT | Giữ định danh đã tham chiếu · Nội bộ |
| Lan | Cột điểm thứ mấy của loại điểm | tinyint unsigned | NO | — | PRIMARY KEY PRIMARY / CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| Diem | Điểm của một lần kiểm tra | decimal(4,2) | NO | — | CHECK bên dưới | 8.00 | Giữ định danh đã tham chiếu · Hạn chế |

- CHECK `(Lan between 1 and 10)`
- CHECK `(Diem between 0 and 10)`
- INDEX `MaLoaiDiem (MaLoaiDiem)`
- UNIQUE/PK `PRIMARY (MaBangDiem, MaHocSinh, MaLoaiDiem, Lan)`

## GIAOVIEN

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaGiaoVien | Định danh hồ sơ giáo viên | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 4 | Giữ định danh đã tham chiếu · Hạn chế |
| HoTen | Tên hiển thị của hồ sơ | varchar(100) · utf8mb4_vi_0900_ai_ci | NO | — | — | Hồ sơ thử | Giữ định danh đã tham chiếu · Hạn chế |
| Email | Địa chỉ email hồ sơ hoặc projection liên kết | varchar(254) · utf8mb4_vi_0900_ai_ci | NO | — | — | fixture@example.test | Giữ định danh đã tham chiếu · Hạn chế |
| EmailChuan | Email chuẩn hóa tự sinh để kiểm tra trùng | varchar(254) · utf8mb4_0900_as_cs | YES | lower(trim(`Email`)) | UNIQUE EmailChuan | fixture@example.test | Giữ định danh đã tham chiếu · Hạn chế |
| HoatDong | Cờ hoạt động danh mục | tinyint(1) | NO | 1 | CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(HoatDong in (0,1))`
- UNIQUE/PK `EmailChuan (EmailChuan)`
- UNIQUE/PK `PRIMARY (MaGiaoVien)`

## HOCKY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | auto_increment | UNIQUE MaHocKy / PRIMARY KEY PRIMARY | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY HOCKY_ibfk_1 → NAMHOC.MaNamHoc / UNIQUE MaHocKy / UNIQUE MaNamHoc | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| SoKy | Số kỳ trong năm | tinyint unsigned | NO | — | UNIQUE MaNamHoc / CHECK bên dưới | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| NgayBatDau | Ngày bắt đầu theo lịch | date | NO | — | CHECK bên dưới | 2080-09-01 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| NgayKetThuc | Ngày kết thúc theo lịch | date | NO | — | CHECK bên dưới | 2081-06-30 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| DaChot | Trạng thái chốt kỳ | tinyint(1) | NO | 0 | CHECK bên dưới | 0 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| NguongMonKhiChot | Ngưỡng môn tại lúc đóng kỳ | decimal(4,2) | YES | — | CHECK bên dưới | 5.00 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| NguongKyKhiChot | Ngưỡng kỳ tại lúc đóng kỳ | decimal(4,2) | YES | — | CHECK bên dưới | 5.00 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| PhienBanThamSoKhiChot | Phiên bản cấu hình tại lúc đóng kỳ | int unsigned | YES | — | CHECK bên dưới | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| NgayChot | Ngày chốt học kỳ, NULL là đang mở | date | YES | — | CHECK bên dưới | NULL | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- CHECK `((DaChot = 1) or (NgayChot is null))`
- CHECK `((SoKy in (1,2)) and (NgayBatDau < NgayKetThuc))`
- CHECK `(((DaChot = 0) and (NguongMonKhiChot is null) and (NguongKyKhiChot is null) and (PhienBanThamSoKhiChot is null)) or ((DaChot = 1) and (NguongMonKhiChot is not null) and (NguongKyKhiChot is not null) and (NguongMonKhiChot between 0 and 10) and (NguongKyKhiChot between 0 and 10) and (PhienBanThamSoKhiChot > 0) and (PhienBanThamSoKhiChot is not null)))`
- UNIQUE/PK `MaHocKy (MaHocKy, MaNamHoc)`
- UNIQUE/PK `MaNamHoc (MaNamHoc, SoKy)`
- UNIQUE/PK `PRIMARY (MaHocKy)`

## HOCSINH

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaHocSinh | Khóa hồ sơ học sinh ổn định | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 101 | Giữ định danh đã tham chiếu · Hạn chế |
| HoTen | Tên hiển thị của hồ sơ | varchar(100) · utf8mb4_vi_0900_ai_ci | NO | — | — | Hồ sơ thử | Giữ định danh đã tham chiếu · Hạn chế |
| GioiTinh | Giá trị giới tính theo miền đã duyệt ở BUS | varchar(5) · utf8mb4_vi_0900_ai_ci | NO | — | — | Nam | Giữ định danh đã tham chiếu · Hạn chế |
| NgaySinh | Ngày sinh | date | NO | — | — | 2084-03-01 | Giữ định danh đã tham chiếu · Hạn chế |
| DiaChi | Địa chỉ hồ sơ | varchar(150) · utf8mb4_vi_0900_ai_ci | NO | — | — | Địa chỉ fixture | Giữ định danh đã tham chiếu · Hạn chế |
| Email | Địa chỉ email hồ sơ hoặc projection liên kết | varchar(254) · utf8mb4_vi_0900_ai_ci | NO | — | — | fixture@example.test | Giữ định danh đã tham chiếu · Hạn chế |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| NgayNghi | Ngày nghỉ học, chuyển trường hoặc thôi học, NULL là đang học | date | YES | — | CHECK bên dưới | NULL | Giữ định danh đã tham chiếu · Nội bộ |
| LyDoNghi | Nghỉ học, Chuyển trường hoặc Buộc thôi học | varchar(20) · utf8mb4_vi_0900_ai_ci | YES | — | CHECK bên dưới | NULL | Giữ định danh đã tham chiếu · Nội bộ |
| GhiChuNghi | Trường chuyển đến, số quyết định hoặc ghi chú khi nghỉ | varchar(200) · utf8mb4_vi_0900_ai_ci | YES | — | CHECK bên dưới | NULL | Giữ định danh đã tham chiếu · Nội bộ |
| NgayTotNghiep | Ngày xác nhận tốt nghiệp, NULL là chưa | date | YES | — | CHECK bên dưới | NULL | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(((NgayNghi is null) and (LyDoNghi is null) and (GhiChuNghi is null)) or ((NgayNghi is not null) and (LyDoNghi is not null) and (LyDoNghi in (_utf8mb4\'Nghỉ học\',_utf8mb4\'Chuyển trường\',_utf8mb4\'Buộc thôi học\'))))`
- CHECK `((NgayTotNghiep is null) or (NgayNghi is null))`
- INDEX `ix_hocsinh_ten (HoTen, MaHocSinh)`
- UNIQUE/PK `PRIMARY (MaHocSinh)`

## KHOI

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaKhoi | Định danh khối | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| TenKhoi | Tên khối | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | UNIQUE TenKhoi | 10 | Giữ định danh đã tham chiếu · Nội bộ |

- UNIQUE/PK `PRIMARY (MaKhoi)`
- UNIQUE/PK `TenKhoi (TenKhoi)`

## LOAIDIEM

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaLoaiDiem | Mã loại điểm | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | PRIMARY KEY PRIMARY | 15PHUT | Giữ định danh đã tham chiếu · Nội bộ |
| TenLoaiDiem | Tên loại điểm | varchar(40) · utf8mb4_vi_0900_ai_ci | NO | — | UNIQUE TenLoaiDiem | Điểm 15 phút | Giữ định danh đã tham chiếu · Nội bộ |
| ThuTu | Thứ tự hiển thị loại điểm | tinyint unsigned | NO | — | UNIQUE ThuTu | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| SoCot | Số cột điểm mỗi môn trong một học kỳ, 0 là không dùng | tinyint unsigned | NO | — | CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| HeSo | Hệ số khi tính trung bình môn | decimal(4,2) | NO | — | CHECK bên dưới | 2.00 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(SoCot between 0 and 10)`
- CHECK `((HeSo > 0) and (HeSo <= 10))`
- UNIQUE/PK `PRIMARY (MaLoaiDiem)`
- UNIQUE/PK `TenLoaiDiem (TenLoaiDiem)`
- UNIQUE/PK `ThuTu (ThuTu)`

## LOAIDIEMHOCKY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY LOAIDIEMHOCKY_ibfk_1 → HOCKY.MaHocKy / PRIMARY KEY PRIMARY | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaLoaiDiem | Mã loại điểm | varchar(10) · utf8mb4_vi_0900_ai_ci | NO | — | FOREIGN KEY LOAIDIEMHOCKY_ibfk_2 → LOAIDIEM.MaLoaiDiem / PRIMARY KEY PRIMARY | 15PHUT | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| SoCot | Số cột điểm mỗi môn trong một học kỳ, 0 là không dùng | tinyint unsigned | NO | — | CHECK bên dưới | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| HeSo | Hệ số khi tính trung bình môn | decimal(4,2) | NO | — | CHECK bên dưới | 2.00 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- CHECK `(SoCot between 0 and 10)`
- CHECK `((HeSo > 0) and (HeSo <= 10))`
- INDEX `MaLoaiDiem (MaLoaiDiem)`
- UNIQUE/PK `PRIMARY (MaHocKy, MaLoaiDiem)`

## LOP

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaLop | Định danh lớp trong năm | int unsigned | NO | auto_increment | UNIQUE MaLop / PRIMARY KEY PRIMARY | 42 | Giữ định danh đã tham chiếu · Nội bộ |
| MaKhoi | Định danh khối | int unsigned | NO | — | FOREIGN KEY LOP_ibfk_1 → KHOI.MaKhoi | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY LOP_ibfk_2 → NAMHOC.MaNamHoc / UNIQUE MaLop / UNIQUE MaNamHoc | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| TenLop | Tên lớp trong năm | varchar(30) · utf8mb4_vi_0900_ai_ci | NO | — | UNIQUE MaNamHoc | 10A1 | Giữ định danh đã tham chiếu · Nội bộ |
| HoatDong | Cờ hoạt động danh mục | tinyint(1) | NO | 1 | CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(HoatDong in (0,1))`
- INDEX `ix_lop_nam_khoi (MaNamHoc, MaKhoi, MaLop)`
- INDEX `MaKhoi (MaKhoi)`
- UNIQUE/PK `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `MaNamHoc (MaNamHoc, TenLop)`
- UNIQUE/PK `PRIMARY (MaLop)`

## MONHOC

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaMonHoc | Định danh môn ổn định | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 5 | Giữ định danh đã tham chiếu · Nội bộ |
| TenMonHoc | Tên môn danh mục | varchar(80) · utf8mb4_vi_0900_ai_ci | NO | — | UNIQUE TenMonHoc | Môn fixture | Giữ định danh đã tham chiếu · Nội bộ |
| HoatDong | Cờ hoạt động danh mục | tinyint(1) | NO | 1 | CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(HoatDong in (0,1))`
- UNIQUE/PK `PRIMARY (MaMonHoc)`
- UNIQUE/PK `TenMonHoc (TenMonHoc)`

## MONHOCKY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY MONHOCKY_ibfk_1 → HOCKY.MaHocKy / PRIMARY KEY PRIMARY | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaMonHoc | Định danh môn ổn định | int unsigned | NO | — | FOREIGN KEY MONHOCKY_ibfk_2 → MONHOC.MaMonHoc / PRIMARY KEY PRIMARY | 5 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| TinhVaoTongKet | Môn được tính tổng kết trong kỳ | tinyint(1) | NO | 1 | CHECK bên dưới | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- CHECK `(TinhVaoTongKet in (0,1))`
- INDEX `MaMonHoc (MaMonHoc)`
- UNIQUE/PK `PRIMARY (MaHocKy, MaMonHoc)`

## NAMHOC

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| NamBatDau | Năm bắt đầu | smallint unsigned | NO | — | UNIQUE NamBatDau / CHECK bên dưới | 2080 | Giữ định danh đã tham chiếu · Nội bộ |
| NgayBatDau | Ngày bắt đầu theo lịch | date | NO | — | CHECK bên dưới | 2080-09-01 | Giữ định danh đã tham chiếu · Nội bộ |
| NgayKetThuc | Ngày kết thúc theo lịch | date | NO | — | CHECK bên dưới | 2081-06-30 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `((NgayBatDau < NgayKetThuc) and (year(NgayBatDau) = NamBatDau) and (year(NgayKetThuc) = (NamBatDau + 1)))`
- UNIQUE/PK `NamBatDau (NamBatDau)`
- UNIQUE/PK `PRIMARY (MaNamHoc)`

## NHATKYNGHIEPVU

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaSuKien | Định danh sự kiện audit | bigint unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 10 | Bất biến sau khi ghi · Nội bộ |
| MaTaiKhoan | Định danh tài khoản | int unsigned | YES | — | FOREIGN KEY NHATKYNGHIEPVU_ibfk_1 → TAIKHOAN.MaTaiKhoan | 7 | Bất biến sau khi ghi · Hạn chế |
| HanhDong | Loại thao tác được whitelist | varchar(32) · utf8mb4_vi_0900_ai_ci | NO | — | — | assign | Bất biến sau khi ghi · Nội bộ |
| LoaiTaiNguyen | Loại tài nguyên được whitelist | varchar(24) · utf8mb4_vi_0900_ai_ci | NO | — | — | teaching | Bất biến sau khi ghi · Nội bộ |
| KhoaTaiNguyen | Khóa tài nguyên dạng số hoặc tổ hợp số | varchar(100) · utf8mb4_vi_0900_ai_ci | NO | — | — | 1:2:3 | Bất biến sau khi ghi · Nội bộ |
| TuongQuan | Mã liên kết yêu cầu | varchar(64) · utf8mb4_vi_0900_ai_ci | YES | — | — | fixture-request | Bất biến sau khi ghi · Nội bộ |
| Truoc | Giá trị thay đổi trước thao tác theo allowlist | json | YES | — | — | {"teacherId":1} | Bất biến sau khi ghi · Hạn chế |
| Sau | Giá trị thay đổi sau thao tác theo allowlist | json | YES | — | — | {"teacherId":2} | Bất biến sau khi ghi · Hạn chế |
| TaoLuc | Thời gian tạo UTC | datetime(6) | NO | CURRENT_TIMESTAMP(6) DEFAULT_GENERATED | — | 2100-09-01 00:00:00 | Bất biến sau khi ghi · Nội bộ |

- INDEX `ix_nhatky_tainguyen (LoaiTaiNguyen, KhoaTaiNguyen, MaSuKien)`
- INDEX `MaTaiKhoan (MaTaiKhoan)`
- UNIQUE/PK `PRIMARY (MaSuKien)`

## PHANCONGCHUNHIEM

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY PHANCONGCHUNHIEM_ibfk_1 → LOP.MaLop / PRIMARY KEY PRIMARY | 42 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | UNIQUE MaNamHoc / FOREIGN KEY PHANCONGCHUNHIEM_ibfk_1 → LOP.MaNamHoc | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaGiaoVien | Định danh hồ sơ giáo viên | int unsigned | YES | — | UNIQUE MaNamHoc / FOREIGN KEY PHANCONGCHUNHIEM_ibfk_2 → GIAOVIEN.MaGiaoVien | 4 | Giữ phiên hoặc kỳ lịch sử · Hạn chế |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- INDEX `MaGiaoVien (MaGiaoVien)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `MaNamHoc (MaNamHoc, MaGiaoVien)`
- UNIQUE/PK `PRIMARY (MaLop)`

## PHANCONGGIANGDAY

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY PHANCONGGIANGDAY_ibfk_1 → LOP.MaLop / PRIMARY KEY PRIMARY | 42 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY PHANCONGGIANGDAY_ibfk_2 → HOCKY.MaHocKy / FOREIGN KEY PHANCONGGIANGDAY_ibfk_3 → MONHOCKY.MaHocKy / PRIMARY KEY PRIMARY | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaMonHoc | Định danh môn ổn định | int unsigned | NO | — | FOREIGN KEY PHANCONGGIANGDAY_ibfk_3 → MONHOCKY.MaMonHoc / PRIMARY KEY PRIMARY | 5 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY PHANCONGGIANGDAY_ibfk_1 → LOP.MaNamHoc / FOREIGN KEY PHANCONGGIANGDAY_ibfk_2 → HOCKY.MaNamHoc | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaGiaoVien | Định danh hồ sơ giáo viên | int unsigned | YES | — | FOREIGN KEY PHANCONGGIANGDAY_ibfk_4 → GIAOVIEN.MaGiaoVien | 4 | Giữ phiên hoặc kỳ lịch sử · Hạn chế |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- INDEX `ix_giangday_gv_ky (MaGiaoVien, MaHocKy, MaLop, MaMonHoc)`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- INDEX `MaHocKy_2 (MaHocKy, MaMonHoc)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaLop, MaHocKy, MaMonHoc)`

## QUYENGIAOVIEN

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaQuyen | Định danh quyền bổ sung của giáo viên | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 3 | Giữ định danh đã tham chiếu · Nội bộ |
| MaGiaoVien | Định danh hồ sơ giáo viên | int unsigned | NO | — | FOREIGN KEY QUYENGIAOVIEN_ibfk_1 → GIAOVIEN.MaGiaoVien / UNIQUE uq_quyen_pham_vi | 4 | Giữ định danh đã tham chiếu · Hạn chế |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | FOREIGN KEY QUYENGIAOVIEN_ibfk_2 → LOP.MaLop / UNIQUE uq_quyen_pham_vi | 42 | Giữ định danh đã tham chiếu · Nội bộ |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | FOREIGN KEY QUYENGIAOVIEN_ibfk_3 → HOCKY.MaHocKy / FOREIGN KEY QUYENGIAOVIEN_ibfk_4 → MONHOCKY.MaHocKy / UNIQUE uq_quyen_pham_vi | 2 | Giữ định danh đã tham chiếu · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY QUYENGIAOVIEN_ibfk_2 → LOP.MaNamHoc / FOREIGN KEY QUYENGIAOVIEN_ibfk_3 → HOCKY.MaNamHoc | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| MaMonHoc | Định danh môn ổn định | int unsigned | YES | — | FOREIGN KEY QUYENGIAOVIEN_ibfk_4 → MONHOCKY.MaMonHoc / CHECK bên dưới | 5 | Giữ định danh đã tham chiếu · Nội bộ |
| LoaiQuyen | XEM_LOP xem cả lớp, XEM_DIEM xem điểm một môn, NHAP_DIEM nhập và sửa điểm một môn | varchar(9) · utf8mb4_0900_as_cs | NO | — | CHECK bên dưới | NHAP_DIEM | Giữ định danh đã tham chiếu · Nội bộ |
| KhoaMon | Mã môn hoặc 0 khi quyền áp dụng cả lớp, tự sinh để chống trùng | int unsigned | YES | coalesce(`MaMonHoc`,0) | UNIQUE uq_quyen_pham_vi | 5 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `(((LoaiQuyen = _utf8mb4\'XEM_LOP\') and (MaMonHoc is null)) or ((LoaiQuyen in (_utf8mb4\'XEM_DIEM\',_utf8mb4\'NHAP_DIEM\')) and (MaMonHoc is not null)))`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- INDEX `MaHocKy_2 (MaHocKy, MaMonHoc)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaQuyen)`
- UNIQUE/PK `uq_quyen_pham_vi (MaGiaoVien, MaHocKy, MaLop, KhoaMon)`

## SCHEMA_MIGRATIONS

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| version | Tên migration theo thứ tự | varchar(120) · utf8mb4_vi_0900_ai_ci | NO | — | PRIMARY KEY PRIMARY | 001_academic_context.sql | Bất biến sau khi ghi · Nội bộ |
| checksum | SHA-256 tệp migration | char(64) · utf8mb4_vi_0900_ai_ci | NO | — | — | 64 ký tự hex | Bất biến sau khi ghi · Nội bộ |
| schema_hash | SHA-256 định nghĩa schema sau bước này | char(64) · utf8mb4_vi_0900_ai_ci | YES | — | — | 64 ký tự hex | Bất biến sau khi ghi · Nội bộ |
| applied_at | UTC hoàn tất migration | datetime(6) | YES | — | — | 2100-09-01 00:00:00 | Bất biến sau khi ghi · Nội bộ |

- UNIQUE/PK `PRIMARY (version)`

## TAIKHOAN

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaTaiKhoan | Định danh tài khoản | int unsigned | NO | auto_increment | PRIMARY KEY PRIMARY | 7 | Giữ định danh đã tham chiếu · Hạn chế |
| TenDangNhap | Tên đăng nhập | varchar(64) · utf8mb4_vi_0900_ai_ci | NO | — | CHECK bên dưới | fixture-admin | Giữ định danh đã tham chiếu · Hạn chế |
| TenDangNhapChuan | Tên đăng nhập chuẩn hóa tự sinh | varchar(64) · utf8mb4_0900_as_cs | YES | lower(trim(`TenDangNhap`)) | UNIQUE TenDangNhapChuan | fixture-admin | Giữ định danh đã tham chiếu · Hạn chế |
| Email | Địa chỉ email hồ sơ hoặc projection liên kết | varchar(254) · utf8mb4_vi_0900_ai_ci | NO | — | CHECK bên dưới | fixture@example.test | Giữ định danh đã tham chiếu · Hạn chế |
| EmailChuan | Email chuẩn hóa tự sinh để kiểm tra trùng | varchar(254) · utf8mb4_0900_as_cs | YES | lower(trim(`Email`)) | UNIQUE EmailChuan | fixture@example.test | Giữ định danh đã tham chiếu · Hạn chế |
| VaiTro | Vai trò nghiệp vụ | varchar(7) · utf8mb4_0900_as_cs | NO | — | CHECK bên dưới | TEACHER | Giữ định danh đã tham chiếu · Nội bộ |
| HoTenAdmin | Tên hiển thị dành riêng cho Admin | varchar(100) · utf8mb4_vi_0900_ai_ci | YES | — | CHECK bên dưới | Admin fixture | Giữ định danh đã tham chiếu · Hạn chế |
| MaHocSinh | Khóa hồ sơ học sinh ổn định | int unsigned | YES | — | UNIQUE MaHocSinh / FOREIGN KEY TAIKHOAN_ibfk_1 → HOCSINH.MaHocSinh / CHECK bên dưới | 101 | Giữ định danh đã tham chiếu · Hạn chế |
| MaGiaoVien | Định danh hồ sơ giáo viên | int unsigned | YES | — | UNIQUE MaGiaoVien / FOREIGN KEY TAIKHOAN_ibfk_2 → GIAOVIEN.MaGiaoVien / CHECK bên dưới | 4 | Giữ định danh đã tham chiếu · Hạn chế |
| BiKhoa | Tài khoản bị khóa | tinyint(1) | NO | 0 | CHECK bên dưới | 0 | Giữ định danh đã tham chiếu · Nội bộ |
| PasswordHash | Hash dành cho xác thực Phase 13 | varchar(255) · utf8mb4_vi_0900_ai_ci | YES | — | — | NULL | Giữ định danh đã tham chiếu · Bí mật xác thực |
| TaoLuc | Thời gian tạo UTC | datetime(6) | NO | CURRENT_TIMESTAMP(6) DEFAULT_GENERATED | — | 2100-09-01 00:00:00 | Giữ định danh đã tham chiếu · Nội bộ |
| CapNhatLuc | Thời gian cập nhật UTC | datetime(6) | NO | CURRENT_TIMESTAMP(6) DEFAULT_GENERATED on update CURRENT_TIMESTAMP(6) | — | 2100-09-02 00:00:00 | Giữ định danh đã tham chiếu · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `((BiKhoa in (0,1)) and (char_length(trim(TenDangNhap)) > 0) and (char_length(trim(Email)) > 0))`
- CHECK `(((VaiTro = _utf8mb4\'ADMIN\') and (MaHocSinh is null) and (MaGiaoVien is null) and (HoTenAdmin is not null) and (char_length(trim(HoTenAdmin)) > 0)) or ((VaiTro = _utf8mb4\'TEACHER\') and (MaHocSinh is null) and (MaGiaoVien is not null) and (HoTenAdmin is null)) or ((VaiTro = _utf8mb4\'STUDENT\') and (MaHocSinh is not null) and (MaGiaoVien is null) and (HoTenAdmin is null)))`
- UNIQUE/PK `EmailChuan (EmailChuan)`
- INDEX `ix_taikhoan_role_lock (VaiTro, BiKhoa, MaTaiKhoan)`
- UNIQUE/PK `MaGiaoVien (MaGiaoVien)`
- UNIQUE/PK `MaHocSinh (MaHocSinh)`
- UNIQUE/PK `PRIMARY (MaTaiKhoan)`
- UNIQUE/PK `TenDangNhapChuan (TenDangNhapChuan)`

## THAMSO

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Id | Định danh dòng cấu hình hiện hành | tinyint unsigned | NO | — | PRIMARY KEY PRIMARY / CHECK bên dưới | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| TuoiToiThieu | Tuổi tiếp nhận tối thiểu | smallint unsigned | NO | — | CHECK bên dưới | 15 | Giữ định danh đã tham chiếu · Nội bộ |
| TuoiToiDa | Tuổi tiếp nhận tối đa | smallint unsigned | NO | — | CHECK bên dưới | 20 | Giữ định danh đã tham chiếu · Nội bộ |
| SiSoToiDa | Giới hạn sĩ số | smallint unsigned | NO | — | CHECK bên dưới | 40 | Giữ định danh đã tham chiếu · Nội bộ |
| DiemDatMon | Ngưỡng môn | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Giữ định danh đã tham chiếu · Nội bộ |
| DiemDatHocKy | Ngưỡng học kỳ | decimal(4,2) | NO | — | CHECK bên dưới | 5.00 | Giữ định danh đã tham chiếu · Nội bộ |
| PhienBan | Phiên bản chống ghi đè | int unsigned | NO | 1 | — | 1 | Giữ định danh đã tham chiếu · Nội bộ |
| DiemToiThieu | Điểm nhỏ nhất được nhập | decimal(4,2) | NO | 0.00 | CHECK bên dưới | 0.00 | Giữ định danh đã tham chiếu · Nội bộ |
| DiemToiDa | Điểm lớn nhất được nhập | decimal(4,2) | NO | 10.00 | CHECK bên dưới | 10.00 | Giữ định danh đã tham chiếu · Nội bộ |

- CHECK `((Id = 1) and (TuoiToiThieu > 0) and (TuoiToiDa >= TuoiToiThieu) and (SiSoToiDa > 0))`
- CHECK `((DiemDatMon between 0 and 10) and (DiemDatHocKy between 0 and 10))`
- CHECK `((DiemToiThieu >= 0) and (DiemToiThieu < DiemToiDa) and (DiemToiDa <= 10))`
- UNIQUE/PK `PRIMARY (Id)`

## XEPLOP

| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MaHocSinh | Khóa hồ sơ học sinh ổn định | int unsigned | NO | — | UNIQUE MaHocSinh / PRIMARY KEY PRIMARY / FOREIGN KEY XEPLOP_ibfk_1 → HOCSINH.MaHocSinh | 101 | Giữ phiên hoặc kỳ lịch sử · Hạn chế |
| MaHocKy | Định danh kỳ thuộc một năm | int unsigned | NO | — | UNIQUE MaHocSinh / PRIMARY KEY PRIMARY / FOREIGN KEY XEPLOP_ibfk_3 → HOCKY.MaHocKy | 2 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaNamHoc | Khóa định danh năm học | int unsigned | NO | — | FOREIGN KEY XEPLOP_ibfk_2 → LOP.MaNamHoc / FOREIGN KEY XEPLOP_ibfk_3 → HOCKY.MaNamHoc | 1 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| MaLop | Định danh lớp trong năm | int unsigned | NO | — | UNIQUE MaHocSinh / FOREIGN KEY XEPLOP_ibfk_2 → LOP.MaLop | 42 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |
| XepLuc | UTC ghi nhận xếp lớp | datetime(6) | YES | — | — | 2100-09-01 00:00:00 | Giữ phiên hoặc kỳ lịch sử · Nội bộ |

- INDEX `ix_xeplop_lop_ky (MaLop, MaHocKy, MaHocSinh)`
- INDEX `MaHocKy (MaHocKy, MaNamHoc)`
- UNIQUE/PK `MaHocSinh (MaHocSinh, MaHocKy, MaLop)`
- INDEX `MaLop (MaLop, MaNamHoc)`
- UNIQUE/PK `PRIMARY (MaHocSinh, MaHocKy)`
