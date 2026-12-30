# Ma trận quyền TS SIS

Ba vai trò đã duyệt gồm `ADMIN` (Admin), `TEACHER` (Giáo viên) và `STUDENT` (Học sinh). Ma trận mô tả quyền mục tiêu. Hệ thống hiện chưa triển khai xác thực hay phân quyền.

| Khu vực | ADMIN | TEACHER | STUDENT |
|---|---|---|---|
| Tổng quan / Trang chủ | Dashboard Admin | Dashboard Giáo viên | Trang chủ Học sinh |
| Hồ sơ học sinh | Quản lý toàn hệ thống | Tra cứu trong phạm vi phân công | Xem hồ sơ của mình |
| Lớp học | Quản lý lớp và danh sách | Xem lớp phụ trách theo phân công | Xem thông tin lớp của mình |
| Giáo viên và phân công | Quản lý giáo viên, giảng dạy và chủ nhiệm | Xem hồ sơ cá nhân và phạm vi phụ trách qua menu tương ứng | — |
| Môn học | Quản lý dữ liệu môn học | Thao tác theo môn được phân công trong nghiệp vụ liên quan | — |
| Bảng điểm / Kết quả học tập | Quản lý toàn hệ thống | Nhập, sửa điểm trong phạm vi phân công giảng dạy. Xem kết quả lớp chủ nhiệm trong phạm vi phân công chủ nhiệm | Chỉ xem kết quả của mình |
| Báo cáo tổng kết | Quản lý báo cáo toàn hệ thống | Xem và xuất kết quả môn theo phân công; chủ nhiệm xem và xuất kết quả môn và học kỳ của lớp chủ nhiệm. Không quản lý snapshot chính thức | — |
| Quy định | Thay đổi theo YC6 | — | — |
| Tài khoản | Quản lý và cấp tài khoản ba vai trò | — | — |

Dấu — biểu thị khu vực nằm ngoài quyền đã duyệt cho vai trò. Menu Hồ sơ cá nhân của Giáo viên dành cho hồ sơ của chính mình. Phase này chưa chốt quyền chỉnh sửa hồ sơ giáo viên.

## Kiểm tra phạm vi dữ liệu

- Giáo viên bộ môn và giáo viên chủ nhiệm cùng dùng `TEACHER`. Dữ liệu phân công xác định phạm vi lớp, môn và học kỳ theo thao tác. Quyền sửa điểm cần phân công giảng dạy tương ứng. Phân công chủ nhiệm cấp quyền xem kết quả lớp chủ nhiệm và không tự cấp quyền sửa điểm các môn khác.
- Admin cấp thêm quyền cho từng giáo viên ngoài phân công, theo lớp và học kỳ, và thu hồi bất cứ lúc nào (Giáo viên › hồ sơ giáo viên › Quyền bổ sung):

  | Quyền | Phạm vi | Giáo viên làm được |
  |---|---|---|
  | Nhập và sửa điểm (`editGrades`) | Một hoặc nhiều môn của một lớp | Xem danh sách lớp, xem và nhập, sửa điểm môn đó |
  | Xem điểm (`viewGrades`) | Một hoặc nhiều môn của một lớp | Xem danh sách lớp và điểm môn đó |
  | Xem cả lớp (`viewClass`) | Một lớp | Xem điểm mọi môn, kết quả học kỳ và báo cáo của lớp như chủ nhiệm |

  Quyền bổ sung không thay đổi phân công giảng dạy hay chủ nhiệm.
- Chỉ `ADMIN` chốt và mở lại học kỳ, xác nhận tốt nghiệp, cho nghỉ, chuyển trường hoặc buộc thôi học. Kỳ đã chốt thì mọi vai trò chỉ xem; giáo viên vẫn xem được các lớp trong phạm vi của mình ở kỳ đó.
- `STUDENT` chỉ đọc dữ liệu học tập và hồ sơ cá nhân. Thông tin lớp phục vụ mục Lớp của tôi. Điểm và thông tin riêng tư của học sinh khác nằm ngoài quyền truy cập.
- Backend phải kiểm tra vai trò và phạm vi bản ghi ở mỗi thao tác được bảo vệ. Ẩn menu ở frontend chỉ phục vụ điều hướng.

Xem [phạm vi nghiệp vụ](FUNCTIONAL_SCOPE.md) và [menu đã duyệt](NAVIGATION_STRUCTURE.md).
