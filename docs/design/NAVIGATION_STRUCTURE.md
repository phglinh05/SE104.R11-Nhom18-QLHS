# Cấu trúc điều hướng TS SIS

Mỗi cột liệt kê menu đã duyệt theo thứ tự từ trên xuống. Route có metadata tập trung tại `client/src/routes/workspaceRoutes.js`. Dùng `workspacePath` cho URL canonical và `devWorkspacePath` cho URL review.

| ADMIN | TEACHER | STUDENT |
|---|---|---|
| Tổng quan | Tổng quan | Trang chủ |
| Học sinh | Lớp phụ trách | Kết quả học tập |
| Lớp học | Học sinh | Lớp của tôi |
| Giáo viên | Bảng điểm | Hồ sơ cá nhân |
| Môn học | Báo cáo tổng kết | |
| Bảng điểm | Hồ sơ cá nhân | |
| Báo cáo tổng kết | | |
| Quy định | | |
| Tài khoản | | |

MainLayout, AppSidebar, SecondarySidebar, AppHeader và Breadcrumbs nằm tại `client/src/layouts/main/`. `client/src/config/roleNavigation.js` định nghĩa nhãn và nhóm menu cho ba vai trò. Router truyền `menu` từ `workspaceNavigation` cùng khóa phân hệ và route đang hoạt động. MainLayout ở route cha, giữ trạng thái từng sidebar và hiển thị màn hình con qua Outlet.

Các mục Quản lý học vụ của ADMIN mở sidebar thứ cấp theo nghiệp vụ, ví dụ Hồ sơ học sinh, Phân công hoặc Lưu trữ. Sidebar thứ cấp dùng một cột Grid riêng trên desktop và xếp phía trên workspace từ 896px trở xuống. Chọn một chức năng giữ sidebar mở. Nhấn lại phân hệ, chọn nút thu gọn hoặc nhấn Escape khi focus trong sidebar thứ cấp sẽ đóng và trả focus về nút phân hệ.

Mở URL học vụ trực tiếp sẽ mở sidebar của phân hệ đó. Khi điều hướng, làm mới hoặc dùng Back/Forward, sidebar thứ cấp và mục đang chọn cập nhật theo URL. Chọn một phân hệ để xem trước các chức năng hoặc đóng sidebar thứ cấp áp dụng cho vị trí đang xem. Nút Điều hướng ở Header mở hoặc đóng sidebar chính độc lập. Route chi tiết cần mã bản ghi được truy cập từ ngữ cảnh bản ghi. Quyền truy cập dữ liệu phải được thực thi tại backend khi có xác thực thật.

Developer Resource Hub tại `/dev` cho phép đăng nhập bằng tài khoản thử đang hoạt động. Giáo viên và học sinh cần tài khoản liên kết đúng hồ sơ. Danh tính và role giữ theo phiên của tab trong `sessionStorage`. URL không cấp danh tính hoặc quyền truy cập. Nút Đăng xuất cuối Sidebar kết thúc phiên và quay về Hub để đăng nhập lại. Dữ liệu học vụ vẫn lưu trong `localStorage`.

Admin Dashboard đã duyệt ở `/dev/admin/dashboard`. Alias `/dev/admin-dashboard` chuyển hướng cho phiên Admin và giữ query, fragment. Sáu màn hình Giáo viên và bốn màn hình Học sinh dùng cùng Header và MainLayout với Admin. Các query học vụ chỉ lọc dữ liệu trong phạm vi phiên. Router hiện gắn tiền tố `/dev` và loại workspace khỏi build production.

Trong phân hệ Học sinh, nhóm Quản lý hồ sơ gồm Hồ sơ học sinh và Tiếp nhận học sinh. URL `/dev/admin/students?view=lookup` cũ mở thẳng Hồ sơ học sinh. Query `classStatus`, `gradeLevel` và `classId` mở sẵn bộ lọc của cùng một bảng. Liên kết chi tiết có `view=results` vẫn mở hồ sơ và đọc học kỳ từ query.

Trong phân hệ Lớp học, nhóm Quản lý lớp học gồm Danh sách lớp và Xếp lớp học sinh. Đường dẫn `/dev/admin/classes/assign` giữ nguyên và nhận `classId` hoặc `studentId` để chọn trước ngữ cảnh. Phân công chủ nhiệm mở tại `/dev/admin/teachers/assignments?view=homeroom` và có thể nhận thêm `classId`.

Từ Phase 10.4–10.7, Giáo viên có Hồ sơ giáo viên, Phân công chủ nhiệm và Phân công giảng dạy. Hai loại phân công dùng chung route `/dev/admin/teachers/assignments` với ngữ cảnh `view=homeroom` cho chủ nhiệm. Các query `teacherId`, `view=new`, `view=edit` thuộc workspace Hồ sơ giáo viên, và đường dẫn cũ để thêm giáo viên vẫn dùng được.

Môn học và Bảng điểm mở trực tiếp từ sidebar chính. `/dev/admin/grades/entry` giữ lại cho bảng BM4, nhận lớp, môn và học kỳ. `/dev/admin/grades` là sổ bảng điểm và giữ bộ lọc `status=incomplete` từ Dashboard. Sidebar Báo cáo giữ Tổng kết môn, Tổng kết học kỳ và Lịch sử báo cáo. Báo cáo gần đây trên Dashboard liên kết tới bản lưu theo mã.

| Vai trò | Đường dẫn canonical (sau tiền tố vai trò) |
|---|---|
| `/admin` | `/dashboard`, `/students`, `/students/new`, `/students/:id`, `/students/:id/edit`, `/classes`, `/classes/assign`, `/classes/:id`, `/teachers`, `/teachers/assignments`, `/subjects`, `/grades`, `/grades/entry`, `/reports`, `/reports/subject`, `/reports/semester`, `/reports/:id`, `/regulations`, `/accounts` |
| `/teacher` | `/dashboard`, `/classes`, `/students`, `/grades`, `/reports`, `/profile` |
| `/student` | `/dashboard`, `/grades`, `/class`, `/profile` |

`:id` là mã bản ghi. Metadata `parent` tạo breadcrumb cha có liên kết và `menu` giữ mục cha active khi mở form hoặc chi tiết. Workspace chưa có màn hình nghiệp vụ thực dùng PendingModulePage. Đường dẫn dev chưa khai báo hiển thị trang không tìm thấy.

## Điều hướng từ Admin Dashboard

| Điểm điều hướng | Route canonical và ngữ cảnh |
|---|---|
| KPI | `/admin/students`, `/admin/teachers`, `/admin/classes`, `/admin/subjects` |
| Chưa xếp lớp và biểu đồ khối | `/admin/students?classStatus=unassigned` hoặc `/admin/students?gradeLevel=10` (10–12) |
| Thiếu giáo viên chủ nhiệm hoặc bộ môn | `/admin/classes?homeroomStatus=unassigned` hoặc `/admin/teachers/assignments?status=unassigned` |
| Bảng điểm chưa hoàn thiện | `/admin/grades?status=incomplete&semester=1` (1 hoặc 2 theo kỳ đã chọn) |
| Tiến độ theo môn | `/admin/grades` với `subjectId`, `semester` và `gradeLevel` khi đã chọn khối |
| Sáu thao tác trong Resource Hub | `/admin/students/new`, `/admin/students`, `/admin/classes/assign`, `/admin/grades/entry`, `/admin/reports/subject`, `/admin/reports/semester`. Ba thao tác điểm và báo cáo truyền `semester` |

`classId` được registry chấp nhận ở bảng điểm và nhập điểm khi caller có mã lớp thật trong phạm vi tương ứng. Bộ lọc nhận được ở trang chờ chỉ để hiển thị ngữ cảnh. Khi thay trang chờ bằng module, giữ khóa route, tiêu đề, breadcrumb và validate query ở nơi dùng.

Metadata `access.role` và `access.scope` (toàn trường, theo phân công hoặc cá nhân) là điểm tích hợp cho guard sau này. Menu review mỗi vai trò chỉ dẫn trong workspace tương ứng. Xác thực và kiểm tra phạm vi bản ghi vẫn cần triển khai ở backend theo [ma trận quyền](ROLE_PERMISSION_MATRIX.md) và [phạm vi nghiệp vụ](FUNCTIONAL_SCOPE.md).
