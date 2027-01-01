# TS SIS — Hệ thống thông tin học sinh

## Giới thiệu

TS SIS là đồ án Quản lý học sinh của Nhóm 18, lớp SE104.R11, mô phỏng nghiệp vụ học vụ tại Trường THPT Tứ Sắc. Bản demo có giao diện cho Quản trị viên, Giáo viên và Học sinh.

## Yêu cầu môi trường

- Node.js 20.19+ trong nhánh 20.x, hoặc từ 22.12 trở lên.
- npm đi kèm Node.js. Môi trường đã kiểm tra dùng Node.js 26.15.0 và npm 11.21.3.

## Clone và khởi chạy

Chạy các lệnh dưới đây để mở bản demo từ nhánh `feature/ui-foundation`.

```sh
git clone --branch feature/ui-foundation https://github.com/phglinh05/SE104.R11-Nhom18-QLHS.git
cd SE104.R11-Nhom18-QLHS
npm ci --prefix client
npm run dev --prefix client
```

Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay cho `npm`. Vite mặc định dùng cổng 5173. Nếu cổng bận, dùng URL `Local` mà terminal hiển thị.

## Truy cập demo

1. Mở [Developer Resource Hub](http://localhost:5173/dev), chọn **Đăng nhập bằng tài khoản thử**, chọn tài khoản rồi nhấn **Đăng nhập**.
2. Ở lần chạy đầu, chọn **Quản trị viên (quantri)**. Cuối trang Tổng quan, trong nhóm **Xem trước workspace**, chọn **Chuẩn bị dữ liệu xem thử** rồi **Bổ sung dữ liệu** để tạo tài khoản và dữ liệu mẫu cho Giáo viên và Học sinh.
3. Dùng nút **Đăng xuất** ở cuối Sidebar, quay lại Hub rồi đăng nhập bằng tài khoản của vai trò muốn xem.

| Vai trò | Tài khoản mẫu | URL trực tiếp |
| --- | --- | --- |
| Quản trị viên | `quantri` | [Tổng quan Admin](http://localhost:5173/dev/admin/dashboard) |
| Giáo viên | `review.gv01` | [Tổng quan Giáo viên](http://localhost:5173/dev/teacher/dashboard) |
| Học sinh | `review.hs001` | [Trang chủ Học sinh](http://localhost:5173/dev/student/dashboard) |

URL trực tiếp yêu cầu phiên demo đúng vai trò. Khi chưa có phiên, ứng dụng chuyển về Hub để chọn tài khoản.

## Dữ liệu demo và backend

Developer Resource Hub dùng dữ liệu mẫu trong `localStorage` và phiên thử theo tab. Để chạy chế độ này, chỉ cần khởi động client. Workspace đăng nhập máy chủ dùng API Express và dữ liệu MySQL.

Để chạy backend từ source, tạo `server/.env` theo mẫu `server/.env.example` và điền cấu hình MySQL của môi trường muốn dùng. Các file `.env` có thông tin xác thực được giữ trên máy local.

## Web nhóm qua Cloudflare Tunnel

Trên máy đang triển khai, Cloudflare Tunnel chuyển tên miền vào `http://127.0.0.1:10000`. Container `tssis-web-real` phục vụ giao diện và API. Container `tssis-mysql-real` lưu MySQL trong volume `tssis-mysql-real-data`.

Nếu hai container đã dừng, mở Docker Desktop rồi khởi động lại chúng. Dịch vụ Windows `cloudflared` phục vụ tên miền.

```powershell
docker start tssis-mysql-real tssis-web-real
Get-Service cloudflared
Invoke-RestMethod http://127.0.0.1:10000/api/ready
```

Thông tin kết nối của máy triển khai nằm trong `.env.mysql.real` và `.env.web.real`. Mở [TS SIS](https://tssis.nhelenastra.dpdns.org).
