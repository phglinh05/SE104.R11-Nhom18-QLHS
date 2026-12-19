# Quy tắc phát triển SE104.R11-Nhom18-QLHS

Đề tài **Quản lý học sinh** mang thương hiệu **TS SIS** (Hệ thống thông tin học sinh / Student Information System) của Trường THPT Tứ Sắc, trường giả định phục vụ đồ án. Stack hiện tại gồm JavaScript/JSX, React 19, Vite 8, Ant Design 6, React Router DOM 7, Axios, Node.js/Express và MySQL 8.

## Trước khi triển khai

- Đọc [Design System](docs/design/DESIGN_SYSTEM.md), [UI Guidelines](docs/design/UI_GUIDELINES.md), [Component Guide](docs/design/COMPONENT_GUIDE.md) và [Screen Specification](docs/design/SCREEN_SPECIFICATION.md).
- Đối chiếu Landing Page và Login Modal tại `/`, Admin Dashboard tại `/dev/admin/dashboard` và [UI Guidelines](docs/design/UI_GUIDELINES.md). Tra [Asset Manifest](docs/design/ASSET_MANIFEST.md) trước khi dùng asset. Giữ thiết kế đã duyệt khi triển khai màn hình mới.
- Dùng Design System v3.0, token, theme Ant Design và component dùng chung. Dùng Source Sans 3 cho ứng dụng và Noto Serif cho tiêu đề nhận diện. Khu vực nội bộ dùng MainLayout, AppSidebar, AppHeader và cấu hình điều hướng theo vai trò. Hỏi ý kiến nhóm trước khi thiết kế lại giao diện đã duyệt.
- Giữ JavaScript/JSX, ConfigProvider tiếng Việt và Data Router của React Router. Chỉ tạo thư mục, component khi có nhu cầu triển khai. TypeScript và Tailwind CSS nằm ngoài định hướng hiện tại.
- Bám [phạm vi YC1–YC6 và các mở rộng đã duyệt](docs/design/FUNCTIONAL_SCOPE.md), [ma trận quyền](docs/design/ROLE_PERMISSION_MATRIX.md) và [điều hướng](docs/design/NAVIGATION_STRUCTURE.md) cho ADMIN, TEACHER và STUDENT. Backend phải kiểm tra vai trò và phạm vi dữ liệu. Menu chỉ phục vụ điều hướng. Ghi nhận sai lệch giữa tài liệu và source để nhóm xác nhận trước khi đổi API, database hoặc nghiệp vụ.
- Khai báo route, breadcrumb và query trong `client/src/routes/workspaceRoutes.js`. Thay PendingModulePage khi triển khai module. Giữ workspace trong namespace dev cho đến khi có xác thực thật.
- Làm trên feature branch. Dùng [checklist bàn giao](docs/design/UI_GUIDELINES.md#checklist-bàn-giao) và review diff trước khi merge.
