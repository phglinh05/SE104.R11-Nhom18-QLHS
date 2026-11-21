# Phần mềm Quản lý học sinh

Đồ án môn **SE104.R11 – Nhập môn Công nghệ phần mềm**
Trường Đại học Công nghệ Thông tin, ĐHQG-HCM – Khoa Công nghệ Phần mềm

Giảng viên hướng dẫn: TS. Đỗ Thị Thanh Tuyền

## Nhóm 18

| STT | Họ và tên | MSSV | Vai trò |
|---|---|---|---|
| 1 | Hoàng Thái Ngọc | 23521023 | Trưởng nhóm |
| 2 | Phạm Thị Khánh Linh | 23520848 | Thành viên |
| 3 | Trần Thị Phương Linh | 23520851 | Thành viên |
| 4 | Phạm Thị Xuân Mai | 23520911 | Thành viên |

## Công nghệ

- **client:** React (Vite) + Ant Design
- **server:** Node.js + Express, kiến trúc 3 lớp `routes → services (BUS) → repositories (DAL)`
- **CSDL:** MySQL 8 (thư viện `mysql2`)

## Cấu trúc thư mục

```
client/src/pages/     GUI: các màn hình
server/routes/        nhận HTTP, xác thực và phân quyền
server/services/      BUS: kiểm tra qui định, tính toán (không viết SQL)
server/repositories/  DAL: nơi duy nhất viết SQL
```

## Cài đặt và chạy

Yêu cầu: Node.js 20 trở lên, MySQL 8, Git.

1. Kéo code về và cài thư viện:
   ```
   git clone https://github.com/phglinh05/SE104.R11-Nhom18-QLHS.git
   cd SE104.R11-Nhom18-QLHS
   npm run install:all
   ```
2. Tạo file cấu hình: copy `server/.env.example` thành `server/.env`, điền mật khẩu MySQL vào `DB_PASSWORD`
   và một chuỗi bất kỳ vào `JWT_SECRET`.
3. Chạy cả client và server:
   ```
   npm run dev
   ```
   - Client: http://localhost:5173
   - Server: http://localhost:3000 (kiểm tra: http://localhost:3000/api/health)

## Lưu ý

- Không commit file `server/.env`.
- Tên bảng, cột và qui định phải khớp báo cáo (Chương 3, 4).
