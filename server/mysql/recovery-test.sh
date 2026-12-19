#!/bin/sh
set -eu
umask 077
target="${1:-}"
case "$target" in
  tssis_restore_*) suffix="${target#tssis_restore_}" ;;
  *) echo 'Expected dedicated restore schema name' >&2; exit 1 ;;
esac
case "$suffix" in *[!0-9]*|'') exit 1 ;; esac
if [ "${#suffix}" -lt 8 ] || [ "${#suffix}" -gt 14 ]; then exit 1; fi

dump="/tmp/$target.sql"
schema="/tmp/$target-schema.sql"
if [ -e "$dump" ] || [ -e "$schema" ]; then
  echo 'Backup files already exist' >&2
  exit 1
fi
export MYSQL_PWD="$TS_MYSQL_BACKUP_PASSWORD"
mysqldump -h127.0.0.1 -utssis_backup --single-transaction --no-tablespaces --skip-lock-tables --skip-triggers --set-gtid-purged=OFF tssis_test > "$dump"
mysqldump -h127.0.0.1 -utssis_backup --no-data --no-tablespaces --skip-lock-tables --skip-triggers --set-gtid-purged=OFF tssis_test > "$schema"
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
mysql --protocol=socket -uroot -e "CREATE DATABASE $target CHARACTER SET utf8mb4 COLLATE utf8mb4_vi_0900_ai_ci"
mysql --protocol=socket -uroot "$target" < "$dump"
mysql --protocol=socket -uroot -e "GRANT SELECT ON $target.* TO 'tssis_test_migrate'@'%'"
wc -c "$dump" "$schema"
