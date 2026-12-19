# UI Guidelines

Áp dụng [Design System v3.0](DESIGN_SYSTEM.md) cho khu vực nội bộ. Landing Page và Login Modal đang chạy tại `/` là bản đối chiếu cho giao diện công khai.

## Landing Page

Bố cục bất đối xứng phủ khung hình. Header đặt nhận diện bên trái và nút viền vàng “Đăng nhập” bên phải, kèm icon người dùng và mũi tên. Hero hiển thị TS SIS trên một dòng, với TS trắng và SIS champagne gold. Dưới tiêu đề là gạch vàng và mô tả chính thức. Ảnh toàn cảnh trường bên phải được cắt chéo, xen các dải navy, xanh sáng và vàng.

Landing Page dùng layout toàn viewport. Render chữ bằng HTML, nút bằng component, dải hình học bằng CSS hoặc SVG. Logo và ảnh trường là asset độc lập. Giữ nội dung trong header và hero.

Header desktop căn giữa theo chiều dọc theo thứ tự logo PNG trong suốt, tên trường serif hai dòng, divider dọc và cụm TS SIS / Student Information System dùng Source Sans 3. Áp dụng thông số School Brand Block trong [Design System](DESIGN_SYSTEM.md). Ở viewport hẹp, giảm cỡ logo và tên trường, chuyển tên hệ thống xuống hàng để giữ đủ chỗ cho CTA.

### Motion Design Guidelines

Seamless Brand Transition V10.1 chạy một lần cho mỗi lần tải trang, kể cả khi refresh. Tab mở ở nền bắt đầu intro khi được hiển thị. Logo và tên trường là chính các phần tử trong Header, dùng tọa độ đo tại lúc mở trang. Nền phủ navy không nhận thao tác chuột. Focus bàn phím hoặc kích hoạt Đăng nhập kết thúc intro ngay. Landing giữ nguyên lần mount khi modal mở và đóng.

| Thành phần | Delay | Duration |
|---|---:|---:|
| Logo giữa màn hình | 0ms | 350ms |
| Vệt sáng dọc viền khiên | 250ms | 900ms (3 × 300ms) |
| Tên trường | 900ms | 650ms |
| Cụm thương hiệu về Header | 1550ms | 900ms |
| Nền phủ navy | 1550ms | 1100ms |
| Ảnh sân trường | 1550ms | 1000ms |
| Dải hình học | 1650ms | 850ms |
| Tên tiếng Anh trong Header | 1700ms | 500ms |
| CTA | 1750ms | 450ms |
| Hero TS / SIS | 1800ms / 1900ms | 550ms |
| Gạch vàng | 2000ms | 400ms |
| Mô tả | 2050ms | 450ms |

Timeline kết thúc sau 2650ms. Ảnh sân trường thu nhẹ từ 1.025. Vệt sáng theo SVG nằm cách viền khiên gốc, chạy ba vòng liên tục theo chiều kim đồng hồ và giảm sáng ở cuối vòng ba. Khi bật giảm chuyển động, bố cục tĩnh hiển thị ngay. Đổi kích thước hoặc rời trang trong khi intro đang chạy sẽ dọn lớp phủ. Màn hình nghiệp vụ giữ chuyển động hiện hành.

## Authentication Modal

Modal dùng bố cục hai cột, lớp phủ tối và một form đăng nhập nội bộ. Tài khoản do người quản lý hệ thống cấp khi nghiệp vụ quản lý tài khoản được triển khai. Hệ thống không có đăng ký công khai.

CTA mở modal tại chỗ. Cột trái giữ ảnh tháp đồng hồ và lớp phủ navy, dùng tên trường Source Sans 3 viết hoa, tiêu đề TS SIS bằng Noto Serif phối trắng và champagne gold, gạch vàng cùng tên tiếng Việt và tiếng Anh. Form nền trắng dùng Source Sans 3 và căn giữa theo chiều dọc khi đủ chỗ. Khi thiếu chiều cao hoặc có lỗi validation, panel form cuộn riêng và nút đóng nằm ngoài vùng cuộn. Tablet thu cột ảnh, mobile đến 640px ẩn ảnh.

Form kiểm tra tên đăng nhập và mật khẩu bắt buộc. Gửi hợp lệ hoặc chọn quên mật khẩu hiển thị thông báo chưa kết nối. Ghi nhớ đăng nhập chưa có lưu trữ.

Overlay vào 250ms, modal fade và trượt dọc 12px trong 300ms, đóng bằng fade 200ms. Chế độ giảm chuyển động bỏ qua dịch chuyển. Landing giữ nguyên lần mount khi mở và đóng modal.

## Khu vực nội bộ · ADMIN DASHBOARD APPROVED REFERENCE

Một MainLayout và Sidebar dùng chung phục vụ ba Dashboard riêng cho ADMIN, TEACHER và STUDENT. Thứ tự menu theo [Navigation Structure](NAVIGATION_STRUCTURE.md). Backend áp dụng cả quyền theo vai trò và phạm vi dữ liệu theo [Role Permission Matrix](ROLE_PERMISSION_MATRIX.md).

Admin Dashboard tại `/dev/admin-dashboard` là tham chiếu đã duyệt cho bố cục, phân cấp chữ, KPI phẳng, biểu đồ, báo cáo và InstitutionalResourceHub. Điều hướng dùng sidebar chính và sidebar thứ cấp theo [Navigation Structure](NAVIGATION_STRUCTURE.md).

MainLayout giữ các sidebar và Header qua Outlet. Sidebar thứ cấp chiếm một cột thật trong Grid trên desktop. Từ 896px trở xuống, nó xếp phía trên workspace. Chuyển chiều rộng cột trong 190ms và bỏ chuyển động khi bật reduced motion. Header dùng biểu tượng điều hướng có nhãn truy cập và Breadcrumbs. Avatar, tên và vai trò của tài khoản demo nằm trong sidebar chính. PageHeader đặt tiêu đề và ngữ cảnh nghiệp vụ cần thiết. Các mã biểu mẫu và mã yêu cầu chỉ dùng trong tài liệu truy vết. Đặt InstitutionalResourceHub trong vùng nội dung ở Dashboard hoặc màn hình phù hợp.

Ghép AcademicToolbar với bảng trên cùng bề mặt. Dùng nhãn ngắn cho bộ lọc, icon tìm kiếm đơn sắc và một hành động chính theo ngữ cảnh. Dùng divider ở ranh giới giữa hai vùng xếp lớp hoặc giữa danh mục và chi tiết. Khi workspace hẹp, xếp các vùng theo chiều dọc và giữ cuộn ngang bên trong lưới dữ liệu.

Ô nhập liệu hiển thị một viền Academic Navy khi focus. Với Input có prefix hoặc suffix, wrapper Ant Design sở hữu viền focus. Trạng thái lỗi giữ màu ngữ nghĩa. Academic Ledger có biến thể Navy cho sổ nghiệp vụ và Light Navy cho danh mục môn. Cả hai giữ màu tiêu đề khi sắp xếp.

## Mẫu bố cục

| Mẫu | Mục đích và cấu trúc | Component và quy tắc | Trạng thái và áp dụng |
|---|---|---|---|
| Landing Page | Nhận diện và điểm vào hệ thống. Header, hero, ảnh trường | LandingPage, Button. Giữ bố cục bất đối xứng | Bình thường, hover, focus CTA. Trang công khai |
| Authentication Modal | Tiếp cận form xác thực trên Landing | Modal, Form, Input.Password. Overlay và hai cột ở desktop | Validation và phản hồi chưa kết nối. Đăng nhập nội bộ |
| Dashboard | Tổng quan với PageHeader, thống kê, trực quan hóa và thông tin liên quan | StatCard, ChartCard, DetailSection. Chỉ dùng dữ liệu có phạm vi đã xác nhận | Loading, empty, error, có dữ liệu. Chỉ định hướng |
| Danh sách và tra cứu | PageHeader, tìm kiếm, bộ lọc, bảng, phân trang | FilterBar, DataTable. Cột và bộ lọc theo biểu mẫu | Loading, empty, lỗi tải, chưa đủ điểm. YC2, YC3, báo cáo đã lưu |
| Nhập liệu | PageHeader, các nhóm trường và hành động | FormSection, Button. Kiểm tra bắt buộc và quy định, thông báo cạnh trường | Chưa nhập, lỗi, đang lưu, thành công. YC1, YC2 |
| Bảng điểm chỉnh sửa | Chọn lớp, môn, học kỳ, nhập điểm, lưu | FilterBar, DataTable chỉnh sửa. Giữ ô chưa nhập, kiểm tra 0–10 | Chưa chọn, loading, ô lỗi, lưu thành công/thất bại. YC4 |
| Chi tiết | PageHeader, các nhóm thông tin, dữ liệu liên quan và thao tác phù hợp | DetailSection, DataTable khi có dữ liệu liên quan. Chỉ hiện hành động thuộc nghiệp vụ | Loading, lỗi, không có dữ liệu liên quan. Báo cáo đã lưu YC5 |
| Báo cáo | Bộ lọc, tóm tắt, bảng kết quả, lưu và xuất | FilterBar, DataTable, Button. Tách hành động lập mới với xem bản lưu | Chưa chọn, loading, empty, lỗi, lưu thành công. YC5.1–YC5.2 |
| Cài đặt | PageHeader, khu vực hoặc tab quy định, trường nhập và lưu | FormSection, Tabs khi cần, ConfirmDialog cho thay đổi quan trọng | Validation, đang lưu, thành công/lỗi. YC6 |

Đối chiếu các giao diện đã duyệt theo [danh mục màn hình](SCREEN_SPECIFICATION.md).

## Tương tác và khả năng tiếp cận

- Form đặt label phía trên, dấu `*` cho trường bắt buộc, placeholder chỉ bổ trợ. Hiện lỗi cạnh trường, chặn gửi lặp khi đang xử lý. Nút primary cho thao tác chính, secondary cho thao tác phụ, danger cho thao tác phá hủy, disabled khi chưa khả dụng.
- Bảng có tiêu đề, header dễ nhận biết và chiều cao hàng thống nhất. Chỉ thêm tìm kiếm, lọc, phân trang và cột theo nhu cầu nghiệp vụ. Hiện trạng thái tải, lỗi và rỗng.
- Modal có tiêu đề, hành động chính và cách đóng/hủy rõ. Xác nhận khi xóa hoặc thay đổi quan trọng theo nghiệp vụ. Hỗ trợ bàn phím, giữ focus trong modal và trả focus về nút mở sau khi đóng.
- Desktop-first, kiểm tra laptop, tablet và mobile. Cho Sidebar thu gọn, form nhiều cột chuyển thành một cột, bảng cuộn ngang trong vùng bảng. Giữ CTA, form và nút đóng truy cập được trên màn hình hẹp. Bố cục modal hẹp cần review khi triển khai.
- Kiểm tra thứ tự Tab, focus nhìn thấy, độ tương phản, nhãn cho nút icon và thông báo trạng thái bằng chữ hoặc biểu tượng kèm màu.

## Định hướng tổ chức frontend

Giữ Vite, JavaScript/JSX, `App.jsx`, `main.jsx`, ConfigProvider viVN và Data Router của React Router. Shared components nằm tại `src/components/common/`, khung nội bộ tại `src/layouts/main/`, báo cáo dùng chung tại `src/features/reports/` và Dashboard tại `src/features/admin/dashboard/`. Route review và Gallery chỉ có khi chạy dev. Xem [Component Guide](COMPONENT_GUIDE.md).

## Checklist bàn giao

- [ ] Đối chiếu giao diện đang chạy, nhận diện, typography, layout và nguồn asset với [Design System](DESIGN_SYSTEM.md) và [Asset Manifest](ASSET_MANIFEST.md).
- [ ] Kiểm tra viewport hẹp, cuộn bảng, tương phản, label, focus, bàn phím, reduced motion và các trạng thái tải, rỗng, lỗi, thành công.
- [ ] Đối chiếu nghiệp vụ, quyền và [route](NAVIGATION_STRUCTURE.md). Đánh dấu mock data, kiểm tra tên file PDF theo ngày lập và loại route review khỏi build production.
- [ ] Review diff, chạy build và lint frontend trước khi merge. Dùng `npm.cmd` nếu PowerShell chặn `npm.ps1`.
