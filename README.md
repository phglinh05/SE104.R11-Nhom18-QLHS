# TS SIS — Hệ thống thông tin học sinh

## Giới thiệu

TS SIS là đồ án Quản lý học sinh của Nhóm 18, lớp SE104.R11, mô phỏng nghiệp vụ học vụ tại Trường THPT Tứ Sắc. Bản demo có giao diện cho Quản trị viên, Giáo viên và Học sinh.

## Yêu cầu môi trường

- Node.js 20.19+ trong nhánh 20.x, hoặc từ 22.12 trở lên.
- npm đi kèm Node.js. Môi trường đã kiểm tra dùng Node.js 26.15.0 và npm 11.21.3.

## Clone và khởi chạy

Sau khi nhánh `feature/ui-foundation` có trên GitHub, chạy các lệnh sau:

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

Demo chạy độc lập với frontend. Dữ liệu học vụ mẫu và các thay đổi được lưu trong `localStorage` của trình duyệt, còn phiên thử được lưu theo tab. Các workspace demo chỉ có trong chế độ development. Tích hợp API nghiệp vụ và xác thực backend chưa hoàn tất, nên chạy demo không cần khởi động server, cấu hình `.env` hoặc kết nối MySQL.
