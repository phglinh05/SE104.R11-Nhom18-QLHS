# Nghiên cứu UI nghiệp vụ TS SIS

## Áp dụng vào sáu workspace Admin

| Workspace | Nguồn và cách áp dụng |
| --- | --- |
| Điều hướng, học sinh | Giữ tên, mã và liên kết lớp trong phần đầu hồ sơ, xem kết quả theo học kỳ tại đó. Thanh tìm kiếm và bộ lọc gắn với cùng bảng Hồ sơ học sinh. [PowerSchool Student Menu](https://ps.powerschool-docs.com/pssis-admin/latest/student-menu), [Carbon Data Table](https://v10.carbondesignsystem.com/components/data-table/usage/) |
| Lớp học | Đưa tìm kiếm và lựa chọn vào từng vùng của BM2. Hiện sĩ số và chênh lệch thêm/bớt trước khi lưu. Trình bày danh sách hiện tại cạnh nguồn học sinh đủ điều kiện. [Carbon Data Table](https://v10.carbondesignsystem.com/components/data-table/usage/), [openSIS Student Course Schedule](https://help.opensis.com/portal/en/kb/articles/manage-a-student-s-course-schedule) |
| Giáo viên | Từ luồng chọn giáo viên và section của openSIS, dùng ma trận lớp–môn có ngữ cảnh học kỳ, lọc theo giáo viên và ô trống rõ ràng. Kiểm tra xung đột chủ nhiệm theo lớp. Lịch dạy và phòng học nằm ngoài phạm vi. [openSIS Schedule Teachers](https://help.opensis.com/portal/en/kb/articles/schedule-teachers) |
| Môn học | Áp dụng phân biệt môn học và lớp theo section của openSIS vào danh mục với vùng chi tiết và liên kết phân công. Đổi trạng thái áp dụng giữ toàn bộ điểm và snapshot. [openSIS Courses vs Course Sections](https://help.opensis.com/portal/en/kb/articles/understanding-courses-vs-course-sections-in-opensis) |
| Bảng điểm | Giữ ngữ cảnh lớp–môn–học kỳ ở trên lưới và tên học sinh ở cột cố định. Nhập BM4 trực tiếp trong ô, dùng Enter/phím mũi tên để di chuyển. [Canvas Gradebook](https://community.instructure.com/en/instructure/kb/articles/660826-how-do-i-use-the-gradebook) |
| Báo cáo | Tách điều kiện lập khỏi bản xem trước và lịch sử. Bản xem trước trình bày dạng văn bản học vụ. Bản lưu giữ số liệu tại lúc xem trước và tính tỷ lệ theo sĩ số. Mỗi lần lưu phát sinh mã mới. [Frappe Printing](https://docs.frappe.io/framework/user/en/desk/printing) |

## Phase 10.2 · Swiss Editorial

Tiêu đề và thông tin phụ dùng cỡ chữ khác nhau và chung trục căn trái. Hồ sơ BM1 và form tiếp nhận dùng lưới bất đối xứng với nhãn nhóm ở cột hẹp và dữ liệu ở cột rộng. Sổ học sinh dùng cột tên linh hoạt, mã và ngày sinh dùng chữ số cùng độ rộng. Toolbar, trạng thái xếp lớp và bảng nằm trong cùng bề mặt. Ảnh tham chiếu riêng của người dùng chưa tìm thấy trong tệp đính kèm hoặc workspace. [Mẫu poster lưới Swiss](https://www.cosmos.so/kpri411/swiss-design), [Swissted](https://www.swissted.com/)

## Trạng thái tích hợp

- Sáu workspace Admin dùng một snapshot demo trong `localStorage` của origin hiện tại. Dữ liệu gồm học sinh, lớp, giáo viên, môn học, phân công, cặp điểm và báo cáo. Mọi thao tác ghi cập nhật kho dữ liệu này.
- Chỉ chạy dưới `/dev/admin`. Backend hiện có `GET /api/health`; chưa có API nghiệp vụ hoặc phiên xác thực thật. Khi nối API, backend cần bảo vệ quyền, kiểm tra các quy định và ghi phân lớp, điểm, báo cáo với giao dịch phù hợp.
- Các giá trị minh họa của YC6 đối chiếu `server/seed.sql`. Phase 11 bổ sung chỉnh sửa quy định và quản lý tài khoản vào cùng kho demo. Áp dụng theo năm học và phân quyền backend vẫn chờ triển khai. Xem [audit Phase 12.1](../DATABASE_BACKEND_AUDIT.md).
- Chưa tìm thấy `Nhom18QLHS(2).docx` trong workspace. BM1–BM5 được đối chiếu theo yêu cầu đã cung cấp, tài liệu dự án và SQL hiện có. Từ Phase 10.3, Admin Dashboard đọc cùng bộ dữ liệu học vụ, gồm báo cáo đã lưu.

## Phase 10.3 · Lớp học

Danh sách lớp dùng một bảng với các góc nhìn theo khối. Hồ sơ lớp tách định danh và số liệu khỏi danh sách thành viên BM2. Hai vùng xếp lớp trình bày nguồn học sinh chưa xếp và lớp đích, đánh dấu bổ sung dự kiến cho tới khi lưu. Sĩ số tối đa đọc từ cấu hình quy định demo. Phân công chủ nhiệm thuộc workflow Giáo viên.
