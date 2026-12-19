#!/bin/sh
set -eu

# A limited password alphabet keeps generated credentials safe to interpolate in bootstrap SQL.
for value in "$TS_MYSQL_DEV_MIGRATION_PASSWORD" "$TS_MYSQL_TEST_MIGRATION_PASSWORD" "$TS_MYSQL_DEV_PASSWORD" "$TS_MYSQL_TEST_PASSWORD" "$TS_MYSQL_BACKUP_PASSWORD"; do
  case "$value" in
    *[!a-zA-Z0-9_-]*|'') echo 'Bootstrap passwords must use letters, numbers, _ or -' >&2; exit 1 ;;
  esac
  if [ "${#value}" -lt 24 ]; then echo 'Bootstrap password too short' >&2; exit 1; fi
done
MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=socket -uroot <<SQL
CREATE DATABASE tssis_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_vi_0900_ai_ci;
CREATE DATABASE tssis_test CHARACTER SET utf8mb4 COLLATE utf8mb4_vi_0900_ai_ci;
CREATE USER 'tssis_dev_migrate'@'%' IDENTIFIED BY '$TS_MYSQL_DEV_MIGRATION_PASSWORD';
CREATE USER 'tssis_test_migrate'@'%' IDENTIFIED BY '$TS_MYSQL_TEST_MIGRATION_PASSWORD';
CREATE USER 'tssis_dev_app'@'%' IDENTIFIED BY '$TS_MYSQL_DEV_PASSWORD';
CREATE USER 'tssis_test_app'@'%' IDENTIFIED BY '$TS_MYSQL_TEST_PASSWORD';
CREATE USER 'tssis_backup'@'%' IDENTIFIED BY '$TS_MYSQL_BACKUP_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON tssis_dev.* TO 'tssis_dev_migrate'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON tssis_test.* TO 'tssis_test_migrate'@'%';
GRANT SELECT ON tssis_dev.* TO 'tssis_backup'@'%';
GRANT SELECT ON tssis_test.* TO 'tssis_backup'@'%';
SQL
