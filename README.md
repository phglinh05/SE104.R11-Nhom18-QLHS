# Phần mềm Quản lý học sinh (TS SIS)

Đồ án môn Nhập môn Công nghệ phần mềm, lớp SE104.R11, Trường Đại học Công nghệ Thông tin, ĐHQG-HCM.

Phần mềm quản lý học sinh cho một trường THPT, từ lúc tiếp nhận hồ sơ, xếp lớp, nhập điểm đến khi tổng kết và xét lên lớp. Có ba loại tài khoản:

- Quản trị viên: tiếp nhận học sinh, xếp lớp, quản lý giáo viên và tài khoản, phân công, lập báo cáo, chốt học kỳ, xét lên lớp, thay đổi quy định.
- Giáo viên: xem lớp được phân công, nhập điểm, lập báo cáo tổng kết.
- Học sinh: xem điểm, lớp và hồ sơ của mình.

Trang web của nhóm: https://tssis.nhelenastra.dpdns.org/

Lưu ý: web chạy trên máy của nhóm nên chỉ vào được khi máy chủ đang bật. Nếu không vào được thì chạy trên máy cá nhân theo hướng dẫn bên dưới.

## Công nghệ

- Giao diện: React 19, Ant Design 6, Vite 8
- Máy chủ: Node.js, Express 5
- Cơ sở dữ liệu: MySQL 8.4 chạy bằng Docker

## Cài đặt

Cần có Node.js 22.12 trở lên, Git và Docker Desktop (mở sẵn trước khi làm). Trên Windows, chạy các lệnh dưới đây bằng Git Bash, không dùng PowerShell.

**1. Tải mã nguồn và cài thư viện**

```sh
git clone https://github.com/phglinh05/SE104.R11-Nhom18-QLHS.git
cd SE104.R11-Nhom18-QLHS
npm run install:all
```

**2. Tạo hai file cấu hình**

```sh
cp server/mysql/.env.example .env.mysql
cp server/.env.example server/.env
```

Trong `.env.mysql`, điền mật khẩu cho tất cả các dòng `PASSWORD`. Mỗi mật khẩu dài ít nhất 24 ký tự, chỉ gồm chữ không dấu, số, `_` và `-`.

Trong `server/.env`, điền ba dòng:

- `DB_PASSWORD`: giống `TS_MYSQL_DEV_PASSWORD` trong `.env.mysql`
- `DB_AUTH_PASSWORD`: giống `TS_MYSQL_AUTH_PASSWORD` trong `.env.mysql`
- `JWT_SECRET`: một chuỗi bất kỳ từ 32 ký tự

Không đưa hai file này lên GitHub.

**3. Bật MySQL và tạo bảng**

Nếu dùng macOS hoặc Linux, chạy `chmod +x server/mysql/bootstrap.sh` trước, không thì MySQL sẽ báo lỗi ở lần bật đầu tiên.

```sh
docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 up -d --wait
node --env-file=.env.mysql server/mysql/setup.js dev
```

**4. Cấp quyền và nạp dữ liệu mẫu**

Chạy cả đoạn trong cùng một cửa sổ Git Bash. Dữ liệu mẫu chỉ nạp một lần.

```sh
dc() { docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 "$@"; }
AUTH_PW=$(grep '^TS_MYSQL_AUTH_PASSWORD=' .env.mysql | cut -d= -f2 | tr -d '\r')

dc exec -T mysql sh -s tssis_dev < server/mysql/grant-app.sh
dc exec -T -e TS_MYSQL_AUTH_PASSWORD="$AUTH_PW" mysql sh -s tssis_dev < server/mysql/grant-auth.sh

for f in admin-demo teacher-demo graduation-demo promotion-demo full-grades-demo; do
  dc exec -T mysql sh -c 'MYSQL_PWD="$TS_MYSQL_DEV_MIGRATION_PASSWORD" mysql --default-character-set=utf8mb4 -utssis_dev_migrate tssis_dev' < server/seeds/$f.sql || break
done
```

**5. Đặt mật khẩu cho tài khoản mẫu**

Tài khoản mẫu ban đầu bị khóa. Lệnh sau mở khóa và in ra mật khẩu để đăng nhập:

```sh
node --env-file=.env.mysql server/mysql/set-password.js dev quantri gv01 hs001 --unlock
```

| Tài khoản | Vai trò |
| --- | --- |
| `quantri` | Quản trị viên |
| `gv01`, `gv02` | Giáo viên |
| `hs001`, `hs101`, `hs201`, `hs202`, `hs203` | Học sinh |

Muốn dùng tài khoản nào thì thêm tên vào lệnh trên.

**6. Chạy**

```sh
npm run dev
```

Mở http://localhost:5173 rồi đăng nhập. Máy chủ API chạy ở cổng 3000, MySQL ở cổng 33326.

Những lần sau chỉ cần mở Docker Desktop rồi chạy:

```sh
docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 up -d --wait
npm run dev
```

## Kiểm thử

```sh
npm test --prefix server
cd client && node --test "src/**/*.test.js"
```

Riêng phần kiểm thử server cần Node.js 24 trở lên. Nếu chưa cấu hình MySQL cho kiểm thử thì các ca cần cơ sở dữ liệu sẽ tự bỏ qua.

## Thư mục

- `client`: giao diện
- `server`: API, migration, dữ liệu mẫu và kiểm thử
- `docs`: tài liệu thiết kế giao diện và cơ sở dữ liệu
