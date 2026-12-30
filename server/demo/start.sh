#!/bin/bash
# Khởi động bản demo: bật MySQL, đặt mật khẩu các tài khoản mẫu theo DEMO_PASSWORD rồi chạy server.
set -euo pipefail
cd /app
: "${JWT_SECRET:?Thiếu biến môi trường JWT_SECRET (ít nhất 32 ký tự)}"
if [ "${#JWT_SECRET}" -lt 32 ]; then echo 'JWT_SECRET phải có ít nhất 32 ký tự' >&2; exit 1; fi
DEMO_PASSWORD="${DEMO_PASSWORD:-}"
if [ "${#DEMO_PASSWORD}" -lt 8 ]; then echo 'DEMO_PASSWORD phải có ít nhất 8 ký tự' >&2; exit 1; fi

mysqld --defaults-file=/etc/mysql-demo.cnf &
database=$!
for _ in $(seq 120); do mysqladmin --silent ping 2>/dev/null && break; sleep 0.5; done

set -a; . /data/env; set +a
TS_NEW_PASSWORD="$DEMO_PASSWORD" node server/mysql/set-password.js dev quantri gv01 gv02 hs001 hs101 hs201 hs202 hs203 --unlock
unset DEMO_PASSWORD TS_MYSQL_DEV_MIGRATION_PASSWORD

node --max-old-space-size=128 server/index.js &
server=$!
trap 'kill -TERM $server 2>/dev/null || true' TERM INT
# Server hoặc MySQL dừng thì dừng cả container để nền tảng khởi động lại.
wait -n || true
kill -TERM $server 2>/dev/null || true
wait $server || true
kill -TERM $database 2>/dev/null || true
wait $database || true
