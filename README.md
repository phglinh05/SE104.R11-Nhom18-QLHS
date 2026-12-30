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

Bản demo chạy bằng frontend. Dữ liệu học vụ mẫu và các thay đổi được lưu trong `localStorage` của trình duyệt, còn phiên thử được lưu theo tab. Workspace demo chỉ có trong chế độ development. Frontend chưa kết nối MySQL thực tế hay dùng API nghiệp vụ và xác thực backend. Để chạy demo, chỉ cần khởi động client.

## Web demo trên Render

`Dockerfile` đóng gói giao diện, API và MySQL 8.4 kèm dữ liệu mẫu trong một container, `render.yaml` là cấu hình cho Render gói free.

1. Đăng nhập [Render](https://dashboard.render.com), chọn **New > Blueprint** rồi chọn repo và nhánh chứa `render.yaml`.
2. Nhập `DEMO_PASSWORD` (tối thiểu 8 ký tự), đây là mật khẩu chung của các tài khoản `quantri`, `gv01`, `gv02`, `hs001`, `hs101`, `hs201`, `hs202`, `hs203`. Lớp 12A1 có sẵn điểm cả năm để thử chốt học kỳ và xác nhận tốt nghiệp. `hs201` đã qua lớp 10 và đang học 11A1, `hs202` chưa nhập đủ điểm, `hs203` ở lại lớp 10; Ngô Khánh Ngân (10A4) đủ điểm cả năm để thử xét lên lớp 11. `JWT_SECRET` được tự sinh.
3. Chờ build xong rồi mở địa chỉ `https://<tên dịch vụ>.onrender.com`.

Gói free không lưu ổ đĩa: dịch vụ ngủ sau 15 phút không có truy cập, và mỗi lần thức dậy hoặc triển khai lại thì dữ liệu về như ban đầu. Không nhập dữ liệu thật vào bản demo.

Chạy thử trên máy có Docker, thay các giá trị trong ngoặc nhọn:

```sh
docker build -t tssis-demo .
docker run --rm -p 10000:10000 -e JWT_SECRET=<ít nhất 32 ký tự> -e DEMO_PASSWORD=<mật khẩu demo> tssis-demo
```
