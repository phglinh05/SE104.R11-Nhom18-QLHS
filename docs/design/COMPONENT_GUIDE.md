# Component Guide

Các component giao diện dùng chung được export từ `client/src/components/common/index.js`. Chúng dùng chung ConfigProvider, locale tiếng Việt và [Design System v3.0](DESIGN_SYSTEM.md). Trang gọi sở hữu dữ liệu, quyền và callback.

## Component và props

| Component | Props | Cách dùng |
|---|---|---|
| `PageHeader` | `title`, `description?`, `actions?` | Tiêu đề `h1` của trang, mô tả và cụm nút có thể xuống dòng |
| `DataTable` | `columns`, `dataSource`, `rowKey`, `loading?`, `pagination?`, `scroll?`, `emptyText?`, các props Table khác | Ant Design Table với cuộn ngang mặc định `scroll.x = 'max-content'` và thông báo rỗng tiếng Việt. `locale.emptyText` có thể ghi đè. Có thể dùng `pagination={false}` hoặc `scroll={{ x: false }}` |
| `FilterBar` | `search?`, `filters?`, `actions?`, `label?` | Bố trí các điều khiển và đặt tên nhóm. Trang gọi cung cấp nhãn, giá trị và xử lý lọc |
| `FormSection` | `title`, `description?`, `children` | `fieldset` và `legend` nhóm các trường. Đặt trong Ant Design Form để giữ validation và submit |
| `StatCard` | `label`, `value`, `icon?`, `supportingText?` | Card với Statistic. Icon là trang trí, thông tin chính nằm trong nhãn và giá trị |
| `StatusTag` | `status?`, `children?` | `neutral`, `success`, `warning`, `error`, `information`. Có nhãn tiếng Việt mặc định. Có thể truyền nhãn sát nghiệp vụ |
| `LoadingState` | `label?` | Spinner và nhãn với `role="status"` |
| `EmptyState` | `title?`, `description?`, `action?` | Dùng khi chưa có kết quả. Có thể đưa thao tác phù hợp với ngữ cảnh |
| `ErrorState` | `title?`, `description?`, `onRetry?`, `retrying?` | Alert, nút thử lại xuất hiện khi có callback. Trang gọi điều khiển tiến trình |
| `ConfirmDialog` | `open`, `title`, `description?`, `onConfirm`, `onCancel`, `confirmText?`, `cancelText?`, `confirming?`, `danger?` | Modal điều khiển từ trang gọi. Trong khi `confirming`, nút chính báo tải và các cách đóng bị khóa. Khi rảnh có thể hủy bằng nút Hủy, nút đóng hoặc Escape |
| `InstitutionalResourceHub` | `groups` gồm `label` và `actions` có `label`, `href` hoặc `onSelect`, và `internal` cho liên kết React Router | Dùng trong vùng nội dung của Dashboard hoặc màn hình phù hợp. Nhận diện trường giả định lấy từ `brand.js` |

## Ví dụ

```jsx
// Từ một file trong client/src/pages/
import { Button, Input } from 'antd'
import { DataTable, FilterBar, FormSection, PageHeader, StatusTag } from '../components/common'

<PageHeader title="Danh sách demo" actions={<Button>Thao tác phụ</Button>} />
<FilterBar search={<Input aria-label="Tìm bản ghi" value={query} onChange={onSearch} />} />
<DataTable columns={columns} dataSource={rows} rowKey="id" loading={loading} />
<FormSection title="Thông tin chung">{fields}</FormSection>
<StatusTag status="warning">Chờ xác nhận</StatusTag>
```

```jsx
import { ConfirmDialog, ErrorState } from '../components/common'

<ErrorState description="Không tải được dữ liệu" onRetry={reload} retrying={loading} />
<ConfirmDialog
  open={open}
  title="Xóa bản ghi?"
  description="Bản ghi đã xóa sẽ không còn trong danh sách."
  onConfirm={remove}
  onCancel={close}
  confirming={saving}
  danger
/>
```

## Trạng thái và tái sử dụng

- Dùng trực tiếp Button, Input, Select, DatePicker và Form của Ant Design. Giữ mặc định hover, active, focus, disabled và loading từ theme chung. Đặt label hoặc tên truy cập cho điều khiển và giữ dấu hiệu focus.
- Dùng section, divider và khoảng cách để phân nhóm. Dành StatCard cho thống kê cần đứng riêng. Ưu tiên viền 1px và radius theo theme, chỉ dùng shadow nhẹ cho lớp nổi.
- Dùng LoadingState hoặc `DataTable loading` trong lúc tải. Mô tả rõ trạng thái rỗng do bộ lọc. Dùng ErrorState cho lỗi có thể hiểu được. Hiện xác nhận thành công bằng văn bản hoặc StatusTag có nhãn.
- Giữ xử lý API, validation nghiệp vụ và phân quyền ở nơi gọi. Chỉ thêm wrapper khi có hành vi dùng chung rõ ràng.
- Dùng PageHeader, FilterBar và DataTable cho danh sách. Dùng FormSection khi nhóm trường và ConfirmDialog cho thao tác xác nhận. Áp dụng LoadingState, EmptyState, ErrorState và StatusTag theo trạng thái dữ liệu thực tế.
- Dùng MainLayout ở route cha. Workspace truyền `role`, `menu`, `activeMenu`, `activeRoute` và `breadcrumbs` từ registry. AppSidebar, SecondarySidebar, AppHeader và Breadcrumbs thuộc `src/layouts/main/`. Giữ khung hiện tại khi thêm route con. Xem [điều hướng](NAVIGATION_STRUCTURE.md) và [ma trận quyền](ROLE_PERMISSION_MATRIX.md).

## Báo cáo và module

PendingModulePage hiển thị tiêu đề, mã bản ghi và bộ lọc khai báo trong metadata. Thay component này khi module được triển khai, giữ route và breadcrumb trong registry.

`features/reports/ReportPreviewModal.jsx` nhận báo cáo, danh sách báo cáo để xử lý tên trùng, callback đóng và hàm `createDocument(report)` trả `previews` (Blob từng trang A4) và `pdf`. Dùng `reportPdfFilename` để tải từ modal, lịch sử hoặc Dashboard. `reportPresentation.js` cung cấp cột, hàng và cách định dạng tỷ lệ cho cả preview HTML và PDF. Dashboard đọc báo cáo đã lưu từ kho dữ liệu học vụ.

Thêm code nghiệp vụ theo module trong `src/features/` khi triển khai nhóm Students, Classes, Teachers, Subjects, Grades, Reports, Regulations và Accounts. Đưa trang vào route con của MainLayout khi có xác thực và ủy quyền. Thiết kế Admin được duyệt là mẫu đối chiếu cho các module, gồm Sidebar, Header, KPI, bộ lọc, Resource Hub và trải nghiệm PDF.

## Component Gallery

Chạy `npm.cmd run dev --prefix client` trên Windows rồi mở `http://localhost:5173/dev/components` nếu dùng cổng mặc định. Gallery dùng dữ liệu demo trong bộ nhớ. Route và module Gallery chỉ được nạp khi `import.meta.env.DEV` là true. Lệnh build production loại phần demo.

## Authentication Modal

`client/src/components/auth/AuthModal.jsx` nhận `open` và `onClose`. Route `/` nối `LandingPage.onOpenAuth` với trạng thái modal, nạp module khi mở lần đầu và giữ Landing Page được mount. Ant Design Modal quản lý nút đóng, Escape, overlay, khóa cuộn và focus. Nội dung form được tháo sau khi đóng.

`LoginForm` gửi thông tin đăng nhập đến API xác thực. Mục Quên mật khẩu hiển thị email hỗ trợ của quản trị viên. Modal chỉ có giao diện đăng nhập. Xem bố cục, responsive và motion trong [UI Guidelines](UI_GUIDELINES.md#authentication-modal).

Khi đăng nhập thật, bấm tên tài khoản ở cuối Sidebar để mở `AccountSettings`. Họ tên, tên đăng nhập và email hiển thị chỉ đọc. Cả ba vai trò có thể đổi mật khẩu bằng mật khẩu hiện tại và phải đăng nhập lại sau khi đổi thành công. Chỉ Admin cập nhật hồ sơ và thông tin tài khoản trong khu vực quản trị. Email tài khoản mới được tạo từ tên đăng nhập với đuôi `@tssis.edu.vn`.
