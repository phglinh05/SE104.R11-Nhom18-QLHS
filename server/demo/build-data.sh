#!/bin/bash
# Chạy khi build image: khởi tạo MySQL, chạy migration, cấp quyền và nạp dữ liệu mẫu vào /data.
# Mật khẩu kết nối sinh ngẫu nhiên, chỉ dùng bên trong container (MySQL không mở ra ngoài).
set -euo pipefail
cd /app
random() { od -An -N24 -tx1 /dev/urandom | tr -d ' \n'; }

export MYSQL_ROOT_PASSWORD="$(random)" TS_MYSQL_PORT=3306
export TS_MYSQL_DEV_MIGRATION_PASSWORD="$(random)" TS_MYSQL_DEV_PASSWORD="$(random)" TS_MYSQL_AUTH_PASSWORD="$(random)"
export TS_MYSQL_TEST_MIGRATION_PASSWORD="$(random)" TS_MYSQL_TEST_PASSWORD="$(random)" TS_MYSQL_BACKUP_PASSWORD="$(random)"

mysqld --defaults-file=/etc/mysql-demo.cnf --initialize-insecure
mysqld --defaults-file=/etc/mysql-demo.cnf &
for _ in $(seq 60); do mysqladmin -uroot --silent ping && break; sleep 1; done
mysql -uroot -e "ALTER USER root@localhost IDENTIFIED BY '$MYSQL_ROOT_PASSWORD'"

sh server/mysql/bootstrap.sh
node server/mysql/setup.js dev
sh server/mysql/grant-app.sh tssis_dev
sh server/mysql/grant-auth.sh tssis_dev
for seed in admin-demo teacher-demo graduation-demo promotion-demo full-grades-demo; do
  MYSQL_PWD="$TS_MYSQL_DEV_MIGRATION_PASSWORD" mysql --default-character-set=utf8mb4 -utssis_dev_migrate tssis_dev < "server/seeds/$seed.sql"
done
MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqladmin -uroot shutdown
wait

umask 077
cat > /data/env <<ENV
TS_MYSQL_PORT=3306
TS_MYSQL_DEV_MIGRATION_PASSWORD=$TS_MYSQL_DEV_MIGRATION_PASSWORD
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=tssis_dev
DB_POOL_SIZE=5
DB_USER=tssis_dev_app
DB_PASSWORD=$TS_MYSQL_DEV_PASSWORD
DB_AUTH_USER=tssis_dev_auth
DB_AUTH_PASSWORD=$TS_MYSQL_AUTH_PASSWORD
ENV
