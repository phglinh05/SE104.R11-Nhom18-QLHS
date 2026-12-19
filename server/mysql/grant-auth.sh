#!/bin/sh
# Tạo user chỉ đọc các cột đăng nhập của TAIKHOAN (user app không đọc được PasswordHash).
# Chạy từ bash ở thư mục gốc:
#   docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 exec -T \
#     -e TS_MYSQL_AUTH_PASSWORD=... mysql sh -s tssis_dev < server/mysql/grant-auth.sh
set -eu
case "${1:-}" in
  tssis_dev) db=tssis_dev; user=tssis_dev_auth ;;
  tssis_test) db=tssis_test; user=tssis_test_auth ;;
  *) echo 'Expected tssis_dev or tssis_test' >&2; exit 1 ;;
esac
password="${TS_MYSQL_AUTH_PASSWORD:-}"
case "$password" in
  *[!a-zA-Z0-9_-]*|'') echo 'TS_MYSQL_AUTH_PASSWORD must use letters, numbers, _ or -' >&2; exit 1 ;;
esac
if [ "${#password}" -lt 24 ]; then echo 'TS_MYSQL_AUTH_PASSWORD too short' >&2; exit 1; fi
MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=socket -uroot <<SQL
CREATE USER IF NOT EXISTS '$user'@'%' IDENTIFIED BY '$password';
ALTER USER '$user'@'%' IDENTIFIED BY '$password';
GRANT SELECT (MaTaiKhoan, TenDangNhapChuan, VaiTro, MaHocSinh, MaGiaoVien, BiKhoa, PasswordHash) ON $db.TAIKHOAN TO '$user'@'%';
SQL
