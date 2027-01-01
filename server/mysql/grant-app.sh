#!/bin/sh
set -eu
case "${1:-}" in
  tssis_dev) db=tssis_dev; app=tssis_dev_app ;;
  tssis_test) db=tssis_test; app=tssis_test_app ;;
  *) echo 'Expected tssis_dev or tssis_test' >&2; exit 1 ;;
esac
{
  for table in KHOI NAMHOC HOCKY THAMSO LOP HOCSINH XEPLOP MONHOC MONHOCKY GIAOVIEN PHANCONGCHUNHIEM PHANCONGGIANGDAY BANGDIEM CTBANGDIEMMON BAOCAOTKMON BAOCAOTKHOCKY CTBAOCAOTKMON CTBAOCAOTKHOCKY QUYENGIAOVIEN LOAIDIEM LOAIDIEMHOCKY DIEMTHANHPHAN; do
    printf "GRANT SELECT ON %s.%s TO '%s'@'%%';\n" "$db" "$table" "$app"
  done
  for table in HOCSINH XEPLOP LOP MONHOC GIAOVIEN PHANCONGCHUNHIEM PHANCONGGIANGDAY BANGDIEM CTBANGDIEMMON QUYENGIAOVIEN; do
    printf "GRANT INSERT, UPDATE ON %s.%s TO '%s'@'%%';\n" "$db" "$table" "$app"
  done
  for table in BAOCAOTKMON BAOCAOTKHOCKY CTBAOCAOTKMON CTBAOCAOTKHOCKY NHATKYNGHIEPVU; do
    printf "GRANT INSERT ON %s.%s TO '%s'@'%%';\n" "$db" "$table" "$app"
  done
  # Tạo năm học mới, bật/tắt môn theo học kỳ, chuyển lớp và xóa lớp/môn chưa dùng
  for table in NAMHOC HOCKY MONHOCKY LOAIDIEMHOCKY DIEMTHANHPHAN; do
    printf "GRANT INSERT ON %s.%s TO '%s'@'%%';\n" "$db" "$table" "$app"
  done
  for table in LOP MONHOC MONHOCKY PHANCONGCHUNHIEM PHANCONGGIANGDAY BANGDIEM CTBANGDIEMMON QUYENGIAOVIEN DIEMTHANHPHAN; do
    printf "GRANT DELETE ON %s.%s TO '%s'@'%%';\n" "$db" "$table" "$app"
  done
  cat <<SQL
GRANT UPDATE ON $db.MONHOCKY TO '$app'@'%';
GRANT UPDATE (DaChot, NguongMonKhiChot, NguongKyKhiChot, PhienBanThamSoKhiChot, NgayChot) ON $db.HOCKY TO '$app'@'%';
GRANT UPDATE ON $db.THAMSO TO '$app'@'%';
GRANT UPDATE (SoCot, HeSo) ON $db.LOAIDIEM TO '$app'@'%';
GRANT SELECT (MaTaiKhoan, TenDangNhap, TenDangNhapChuan, Email, VaiTro, HoTenAdmin, MaHocSinh, MaGiaoVien, BiKhoa, TaoLuc, CapNhatLuc, PhienBan)
  ON $db.TAIKHOAN TO '$app'@'%';
GRANT INSERT (TenDangNhap, Email, VaiTro, HoTenAdmin, MaHocSinh, MaGiaoVien, BiKhoa),
      UPDATE (TenDangNhap, Email, VaiTro, HoTenAdmin, MaHocSinh, MaGiaoVien, BiKhoa, PhienBan, PasswordHash) ON $db.TAIKHOAN TO '$app'@'%';
SQL
} | MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=socket -uroot
