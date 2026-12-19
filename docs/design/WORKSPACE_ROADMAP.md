# Roadmap hoàn thiện workspace TS SIS

Bản frontend đã qua checkpoint kỹ thuật. Kết quả hardening, giới hạn của dữ liệu demo và các điểm tích hợp nằm trong [Frontend Completion Audit](FRONTEND_COMPLETION_AUDIT.md). Phase 12.2 chờ nhóm duyệt checkpoint Git và các điều kiện backend.

**Tiến độ** · Phase 14.1–14.3 và review Phase 12.1 đã hoàn tất. Phase 12.2–12.6 tiếp tục sau khi duyệt quyết định dữ liệu và xác minh MySQL. Phase 13 là điều kiện mở workspace và API nghiệp vụ trên production. [Bàn giao Phase 14.3](FRONTEND_INTEGRATION_AUDIT.md) · [Database & Backend Audit](../DATABASE_BACKEND_AUDIT.md)

## Chuẩn đối chiếu từ Admin Workspace

Admin Workspace tại `/dev/admin/dashboard` và các màn hình nghiệp vụ tại `/dev/admin/*` là chuẩn đã duyệt cho cả ba vai trò. Đối chiếu trực tiếp implementation khi xây màn hình. Giữ Academic Navy, Source Sans 3, phân cấp chữ, spacing, radius, viền và shadow, icon nét, mật độ bảng, trạng thái hover/active và chuyển động. Ô nhập liệu chỉ có một viền focus Academic Navy. Trang nghiệp vụ dùng bề mặt phẳng. Các mã BM/YC/QĐ và nhãn môi trường demo chỉ dành cho tài liệu hoặc công cụ phát triển.

| Thành phần | Hiện trạng và cách dùng lại |
|---|---|
| Shell, điều hướng, vùng nội dung | `MainLayout`, `AppSidebar` và `SecondarySidebar` (cùng file), `AppHeader`, `Breadcrumbs` đã dùng cho ba role qua `Outlet`. Sidebar chính 224px, thu về 0px. Sidebar thứ cấp 240px, chuyển cột trong 190ms và xếp phía trên ở 56rem trở xuống. Sidebar chính mặc định thu khi tải ở 48rem trở xuống. Header tối thiểu 64px. Giao diện hẹp và reduced motion theo CSS hiện có. [MainLayout](../../client/src/layouts/main/MainLayout.jsx) · [CSS](../../client/src/layouts/main/MainLayout.module.css) · [Internal tokens](../../client/src/styles/internalTokens.module.css) |
| Tiêu đề, lọc, bảng, phân trang | Shared `PageHeader`, `FilterBar`, `DataTable`. Admin dùng `Heading`, `AcademicToolbar`, `SearchGlyph`, `AcademicLedger` và `AcademicGrid` với Ant Design và mẫu bảng hiện hành. Tái sử dụng mẫu phù hợp, chỉ trích xuất phần trình bày khi có nơi gọi thứ hai. Giữ phân trang và cuộn ngang bên trong bảng. [Shared exports](../../client/src/components/common/index.js) · [Academic UI](../../client/src/features/admin/academics/academicUi.jsx) · [Academics CSS](../../client/src/features/admin/academics/Academics.module.css) |
| Form, trạng thái và phản hồi | `FormSection`, `LoadingState`, `EmptyState`, `ErrorState`, `StatusTag`, `ConfirmDialog`; Admin dùng Ant Design Input/Button/Alert/Popconfirm, `SelectField`, phản hồi trong vùng nội dung và `useUnsavedChanges` khi chỉnh sửa. Vận dụng nguyên mẫu chỉ với hành động được phép. [Component Guide](COMPONENT_GUIDE.md) · [Theme](../../client/src/styles/theme.js) · [Unsaved guard](../../client/src/features/admin/academics/useUnsavedChanges.js) |
| Dashboard, modal và tài liệu | Dashboard Admin dùng dải số liệu phẳng, bộ lọc học kỳ và biểu đồ theo nghiệp vụ. `InstitutionalResourceHub` dùng lại khi có liên kết phù hợp. `ReportPreviewModal` là lớp xem tài liệu có sẵn. Audit chưa xác định drawer nghiệp vụ dùng chung trong Admin, nên không đặt drawer làm mặc định. [Dashboard](../../client/src/features/admin/dashboard/AdminDashboard.jsx) · [ReportPreviewModal](../../client/src/features/reports/ReportPreviewModal.jsx) |

Các phần còn gắn Admin phải được tách quyền và dữ liệu trước khi dùng lại. `AcademicLink` xây URL ADMIN; `Gradebook` và `Students` dùng luồng quản trị; `reportDraft` lấy roster theo toàn trường hoặc khối; Dashboard Admin đọc số liệu toàn trường. Teacher và Student nên truyền dữ liệu đã giới hạn vào phần trình bày chung. Giữ các hành vi Admin hiện tại và tránh tạo ba bản sao. [Design System](DESIGN_SYSTEM.md) · [UI Guidelines](UI_GUIDELINES.md)

## Route inventory

Registry có **19 ADMIN, 6 TEACHER, 4 STUDENT**. Canonical là hợp đồng URL. Bản chạy hiện gắn `/dev` và loại workspace khỏi production. Alias `/dev/admin-dashboard` và các route index chuyển hướng là đường dẫn phụ. Query ở route Giáo viên truyền ngữ cảnh kỳ, lớp, môn hoặc học sinh theo whitelist, và được đối chiếu với phân công trước khi dùng.

| Vai trò | Canonical hiện có | Trạng thái trong source |
|---|---|---|
| ADMIN (19) | `/admin/dashboard`; `/admin/students`, `/admin/students/new`, `/admin/students/:id`, `/admin/students/:id/edit`; `/admin/classes`, `/admin/classes/assign`, `/admin/classes/:id`; `/admin/teachers`, `/admin/teachers/assignments`; `/admin/subjects`; `/admin/grades`, `/admin/grades/entry`; `/admin/reports`, `/admin/reports/subject`, `/admin/reports/semester`, `/admin/reports/:id`; `/admin/regulations`; `/admin/accounts` | Dashboard hoặc AcademicWorkspace, dùng dữ liệu demo. |
| TEACHER (6) | `/teacher/dashboard`, `/teacher/classes`, `/teacher/students`, `/teacher/grades`, `/teacher/reports`, `/teacher/profile` | Cả 6 dùng `TeacherWorkspace` trong MainLayout và đọc kho học vụ chung. |
| STUDENT (4) | `/student/dashboard`, `/student/grades`, `/student/class`, `/student/profile` | Cả 4 dùng `StudentWorkspace` trong MainLayout và đọc kho học vụ chung. |

Nguồn: [workspaceRoutes.js](../../client/src/routes/workspaceRoutes.js), [DevWorkspaceRoutes.jsx](../../client/src/pages/dev/DevWorkspaceRoutes.jsx), [App.jsx](../../client/src/App.jsx), [Navigation Structure](NAVIGATION_STRUCTURE.md).

## Ma trận quyền áp dụng

| Dữ liệu hoặc hành động | ADMIN | TEACHER | STUDENT |
|---|---|---|---|
| Dashboard và hồ sơ | Toàn trường | Chỉ số theo phân công, hồ sơ bản thân chỉ đọc | Dữ liệu và hồ sơ bản thân chỉ đọc |
| Lớp và học sinh | Quản lý roster và hồ sơ | Xem lớp, danh sách và dữ liệu học tập cần thiết theo phân công. Chủ nhiệm xem kết quả lớp chủ nhiệm | Xem thông tin lớp của mình và hồ sơ cá nhân |
| Điểm | Nhập/sửa toàn trường | Nhập/sửa khi khớp **giáo viên, lớp, môn, kỳ** đang được phân công. Chủ nhiệm theo lớp có quyền xem | Chỉ đọc điểm của mình |
| Báo cáo | Lập, lưu, xem và xuất theo nghiệp vụ hiện có | Xem và xuất kết quả trong phạm vi phụ trách. Quản lý snapshot chính thức thuộc Admin | Ngoài phạm vi |
| Danh mục, phân công, quy định, tài khoản | Quản lý | Ngoài phạm vi quản trị | Ngoài phạm vi |

Ma trận áp dụng cho render, lookup theo ID, tham số trên URL, xuất tài liệu và cập nhật dữ liệu. Giới hạn Teacher theo phân công giảng dạy hoặc chủ nhiệm phù hợp từng thao tác. Metadata route và việc lọc phía frontend phục vụ kiểm thử dev. Xác thực và kiểm soát bản ghi production thuộc backend. [Ma trận quyền đã duyệt](ROLE_PERMISSION_MATRIX.md)

## Phase 14.1 — Đặc tả Teacher Workspace

| Màn hình | Nội dung và tương tác | Phạm vi/kiểm tra |
|---|---|---|
| Tổng quan · `/teacher/dashboard` | Chọn kỳ, hiển thị lớp/môn được phân công và trạng thái bảng điểm liên quan. Liên kết đến Lớp phụ trách hoặc Bảng điểm. | Lấy số liệu từ phạm vi giáo viên. Không có phân công thì dùng empty state. |
| Lớp phụ trách · `/teacher/classes` | Bảng lớp theo kỳ, phân biệt chủ nhiệm và giảng dạy bằng dữ liệu. Mở roster cùng màn hình. | Chủ nhiệm hiện lưu trên lớp và không có hiệu lực theo kỳ trong kho demo. Giảng dạy lọc theo slot lớp–môn–kỳ. |
| Học sinh · `/teacher/students` | Tìm tên/mã, lọc lớp trong phạm vi, xem chi tiết học tập cần thiết bằng mẫu sổ Admin. | Không sửa hồ sơ hoặc xếp lớp. Kiểm tra ID học sinh cả khi mở trực tiếp hoặc khi phân công đã đổi. |
| Bảng điểm · `/teacher/grades` | Chọn kỳ, lớp, môn. Dùng lưới nhập theo ô, lưu lô, cảnh báo chưa lưu và phản hồi thành công/lỗi. Lớp chủ nhiệm có chế độ xem kết quả. | Kiểm tra phân công và roster trên snapshot mới nhất ngay trước khi ghi. Môn ngoài slot giảng dạy chỉ đọc khi có quyền xem. Giữ điểm trống và 0 riêng. |
| Báo cáo tổng kết · `/teacher/reports` | Chọn kết quả hiện hành hoặc snapshot đã lưu. Xem bảng và tải PDF “Kết quả học tập” qua preview dùng chung. | Tổng kết môn được lọc theo slot giảng dạy hoặc lớp chủ nhiệm. Tổng kết kỳ chỉ theo lớp chủ nhiệm. PDF chỉ có dòng lớp được phép; snapshot gốc giữ nguyên. |
| Hồ sơ cá nhân · `/teacher/profile` | Hiển thị mã, tên và email từ hồ sơ giáo viên liên kết. | Chỉ đọc. |

Header dùng cùng cấu trúc với Admin. Phiên Giáo viên lấy hồ sơ liên kết từ tài khoản thử đã đăng nhập tại Developer Resource Hub. Ghi bảng điểm đọc lại snapshot mới nhất và kiểm tra tài khoản, hồ sơ, slot và roster ngay trước khi cập nhật `localStorage`. Tab khác nhận thay đổi qua sự kiện storage.

### Phase 14.4 — Hoàn thiện Teacher Workspace

- Dashboard tách lớp chủ nhiệm, tiến độ theo phân công và sổ điểm cần hoàn thành. Liên kết giữ lớp, môn hoặc kỳ khi có ngữ cảnh.
- Lớp phụ trách tách góc nhìn giảng dạy và chủ nhiệm bằng điều hướng phụ. Hồ sơ lớp có sĩ số, roster, giáo viên và lối vào kết quả. Hồ sơ học sinh chỉ trình bày dữ liệu học tập theo quyền, có đường dẫn đến lớp và sổ điểm.
- Bảng điểm có sổ tra cứu và lọc, dùng lại `GradeGrid` của Admin để xem/ghi. Điều hướng phụ mở danh sách hoặc sổ cần hoàn thành. Teacher chỉ ghi slot giảng dạy hợp lệ.
- Báo cáo tách kết quả hiện hành và snapshot đã lưu, lọc kỳ/lớp/môn, hiển thị số lượt thiếu điểm và dùng lại bản xem trước PDF. Hồ sơ cá nhân chia thông tin, tài khoản và phân công theo kỳ.
- Kho chung trống mặc định có GV01 chủ nhiệm 10A1, dạy Ngữ văn 10A1 và Toán 10A2 ở kỳ 1. GV03 dùng để xem trạng thái chưa phân công. Dữ liệu đã lưu trong trình duyệt được giữ nguyên. Báo cáo lịch sử cần bản đã lưu từ Admin.

Luồng tách hồ sơ cá nhân khỏi tổng quan lớp và lối vào sổ điểm theo ngữ cảnh tham khảo PowerTeacher Pro. Layout và nhận diện tiếp tục theo Admin Workspace. [Students](https://ps.powerschool-docs.com/powerteacher-pro/latest/students) · [Navigating PowerTeacher Pro](https://ps.powerschool-docs.com/powerteacher-pro/latest/navigating-powerteacher-pro)

Giới hạn cần review 12.1: mô hình hiện tại lưu chủ nhiệm theo lớp và giảng dạy theo lớp–môn–kỳ. Scope báo cáo lịch sử xác định theo phân công hiện có, chưa có lịch sử hiệu lực phân công theo thời điểm lập. Backend cần chốt quyền lịch sử, recheck phân công trong giao dịch lưu điểm, và cấp bản xuất đã lọc theo danh tính thật. [Database audit](../DATABASE_BACKEND_AUDIT.md)

## Phase 14.2 — Đặc tả Student Workspace

| Màn hình | Nội dung và tương tác | Phạm vi/kiểm tra |
|---|---|---|
| Trang chủ · `/student/dashboard` | Tóm tắt lớp hiện tại và kết quả kỳ đã chọn, có liên kết Kết quả học tập. | Hồ sơ cá nhân. Chưa xếp lớp hoặc thiếu điểm có trạng thái riêng. |
| Kết quả học tập · `/student/grades` | Lọc kỳ, bảng môn, điểm 15 phút, điểm 1 tiết, TB môn và kết quả kỳ từ quy tắc hiện hành. | Chỉ đọc điểm của hồ sơ đang xem, kể cả khi URL chứa mã khác. Giữ ô chưa nhập và trạng thái chưa đủ điểm. |
| Lớp của tôi · `/student/class` | Tên lớp, khối, chủ nhiệm và tên giáo viên bộ môn theo học kỳ. | Hiển thị lớp từ `student.classId`. Chỉ hiển thị tên giáo viên trong các phân công của lớp. |
| Hồ sơ cá nhân · `/student/profile` | Thông tin định danh và liên hệ của bản thân theo mẫu hồ sơ chung. | Chỉ đọc từ hồ sơ liên kết. |

`studentView` trả thông tin cá nhân từ hồ sơ của phiên STUDENT, lớp hiện tại, tên giáo viên được phân công và điểm theo học kỳ của chính học sinh. Query chứa mã hồ sơ hoặc lớp khác bị từ chối. Query `semester` chỉ dùng cho ngữ cảnh học vụ. Developer Resource Hub tại `/dev` mở phiên thử theo tài khoản và giữ phiên khi làm mới trong cùng tab. Muốn đổi tài khoản, đăng xuất rồi đăng nhập lại. Khóa tài khoản hoặc thay liên kết khiến phiên mất hiệu lực. Production cần xác thực và phân quyền backend ở Phase 13.

Kho demo áp dụng danh sách môn đang hoạt động cho kết quả của cả hai kỳ, theo cách tính Admin hiện tại. Review Phase 12.1 cần xác định hiệu lực danh mục môn theo kỳ và hợp đồng chỉ đọc cho hồ sơ, lớp, kết quả cá nhân. Backlog 14.3 gồm đối chiếu sâu trạng thái cuộn bảng ở màn hình nhỏ và kiểm thử liên vai trò với phiên đồng thời. [Student selector](../../client/src/features/student/studentData.js)

### Phase 14.5 — Hoàn thiện Student Workspace

- Trang chủ đặt thông tin học sinh và lớp trước phần tổng hợp, tiến độ từng môn và liên kết tới Kết quả học tập, Lớp của tôi, Hồ sơ cá nhân. Liên kết giữ học kỳ hiện tại.
- Kết quả học tập dùng lại bảng chỉ đọc trên Dashboard và trang điểm. Sáu chỉ số tách môn áp dụng, đủ điểm, chưa đủ điểm, đạt, chưa đạt và trung bình kỳ. Ô trống là dấu gạch ngang, điểm 0 hiển thị là 0. Trung bình kỳ chỉ có khi đủ điều kiện theo quy tắc chung.
- Hồ sơ lớp hiển thị sĩ số tổng hợp, chủ nhiệm và phân công bộ môn theo kỳ. Hồ sơ cá nhân chia thông tin cá nhân, học vụ và tài khoản liên kết thực tế. Không có danh sách bạn học hoặc dữ liệu xác thực.
- Ma trận quyền hiện cho Student xem kết quả cá nhân. Quyền in/xuất kết quả cá nhân chưa được ghi nhận, nên giao diện chưa cung cấp thao tác này. Giữ bốn route và bộ chọn hồ sơ trong dev.
- Hồ sơ HS001 xem kỳ 1 đầy đủ và có môn chưa đạt, HS002 có môn chưa đủ điểm, HS011 chưa xếp lớp trong kho khởi tạo. Điểm 0 và điểm kỳ 2 được kiểm thử bằng dữ liệu biệt lập.

Tham khảo cách tách tổng quan và chi tiết điểm theo kỳ trong cổng PowerSchool. [Student and Parent Portal User Guide](https://campussuite-storage.s3.amazonaws.com/prod/1559174/31537bea-f33c-11ed-b66e-0ee3749a616b/2626386/c0a464e2-1774-11ee-bc8f-025370c22e91/file/6711705451182516763.pdf#page=26)

### Phase 14.5 — Bổ sung kiểm chứng dữ liệu

Tại `/dev/admin/dashboard`, cuộn đến Resource Hub và chọn **Chuẩn bị dữ liệu xem thử → Bổ sung dữ liệu**. Bản xem trước liệt kê từng tài khoản, phân công và dòng điểm dự kiến bổ sung cho HS001/10A1. Việc áp dụng đọc lại snapshot, giữ dòng điểm, phân công và tài khoản đã tồn tại, đồng thời bảo toàn báo cáo lịch sử. Cả ba vai trò dùng cùng kho. Nếu HS001 không còn ở lớp mẫu hoặc dữ liệu xung đột, hộp thoại báo phần không thể bổ sung. Không yêu cầu xóa kho.

| Màn hình hoặc mục | Trước bổ sung | Sau bổ sung và ảnh Chrome 1440px |
|---|---|---|
| `/dev/student/dashboard` | IMPLEMENTED WITH DATA cho kỳ 1. Kỳ 2 mặc định thiếu điểm. | HS001 có dữ liệu hai kỳ sau nạp, có tổng hợp, tiến độ theo môn và liên kết theo kỳ. |
| `/dev/student/grades?semester=1` | IMPLEMENTED WITH DATA, chưa thấy độ đầy đủ của kỳ khác ngay trên trang. | Điều hướng hai kỳ có trạng thái dữ liệu và tổng hợp học kỳ. |
| `/dev/student/grades?semester=2` | IMPLEMENTED WITHOUT DATA trong snapshot cũ vì chưa có bảng điểm kỳ 2. | HS001 có đủ điểm thành phần, gồm điểm 0 và môn chưa đạt. |
| `/dev/student/class?semester=2` | PARTIALLY IMPLEMENTED. Môn chưa phân công vắng khỏi danh sách, snapshot cũ có thể thiếu chủ nhiệm. | Sĩ số, chủ nhiệm và tất cả môn áp dụng theo kỳ. Những môn chưa giao có nhãn rõ. |
| `/dev/student/profile` | IMPLEMENTED WITH DATA cho hồ sơ cá nhân, IMPLEMENTED WITHOUT DATA cho mục tài khoản khi chưa liên kết. | HS001 có hồ sơ, học vụ và tên đăng nhập liên kết, chỉ đọc. |
| Sidebar phụ Student | Không có mục riêng trong registry. | Hai học kỳ nằm trong Kết quả học tập. Giữ bốn mục chính, breadcrumb và 29 route. |

Các màn hình dùng MainLayout, sổ `AcademicLedger`, `AcademicToolbar` và CSS hồ sơ Admin. HS002 giữ tình trạng thiếu điểm và HS011 dùng kiểm tra chưa xếp lớp. Ảnh review 14.5 thuộc profile Chrome biệt lập trước khi chuyển bộ chọn tài khoản sang Hub.

### Phase 14.6 — Chuẩn hóa biểu mẫu, bộ lọc và điều hướng

- `AcademicToolbar`, `SelectField`, `SemesterOptions` và `FieldFeedback` dùng chung cách canh đáy control, giới hạn độ rộng, ngắt hàng trên màn hình hẹp và ghi nhãn Học kỳ I/II. `AcademicLedger` giữ màu header và cung cấp thông báo rỗng theo ngữ cảnh.
- Admin rà soát 19 route nghiệp vụ. Form Tài khoản giữ lưới ổn định khi đổi vai trò hoặc hồ sơ, hiển thị email hồ sơ ở ô chỉ đọc và đặt lỗi cạnh trường. Thông báo lưu, khóa và mở khóa dùng Ant Design message.
- Teacher rà soát sáu route. Sidebar phụ quyết định Tổng kết học tập, Lịch sử báo cáo và bảng điểm cần hoàn thành. Toolbar lịch sử chỉ lọc kỳ, loại, lớp, môn phù hợp và chọn báo cáo. Tổng kết môn và kỳ dùng lựa chọn riêng, vẫn lọc theo quyền.
- Student rà soát bốn route. Kết quả học tập dùng một nhóm liên kết kỳ có trạng thái dữ liệu. Trang chủ và Lớp của tôi giữ bộ chọn kỳ tại nơi cần thiết.

Giữ nguyên token, 29 route, công thức và kho nghiệp vụ. Kiểm tra các bảng rộng trong vùng cuộn cục bộ. Các tổ hợp phụ thuộc dữ liệu và trạng thái hiếm từng form chưa có kiểm thử trực quan đầy đủ.

#### Bổ sung typography và kích thước

- Lấy chuẩn Admin hiện hành làm mốc. Tiêu đề workspace 28px/600, tiêu đề section 20px/600, đề mục hồ sơ 16px/600. Nhãn form và bộ lọc 14px/500, điều khiển 14px/400 và cao 40px. Header bảng học vụ giữ 12px/600, nội dung 14px; mã hồ sơ dùng màu phụ khi phù hợp.
- `SearchField`, `SelectField`, `SemesterField` và `AcademicToolbar` định hình ô tìm kiếm, danh sách chọn và chiều rộng linh hoạt. Placeholder phản ánh tiêu chí truy vấn hiện có. Bộ lọc Dashboard Admin dùng chung control native với các workspace. Bộ lọc màn hình hẹp tự xuống hàng.
- Chrome đối chiếu khi dùng cùng viewport/zoom và dữ liệu review.

## Phase 14.3 — Tích hợp và audit frontend

1. Trong cùng origin, Admin gán chủ nhiệm và giảng dạy. Teacher mở đúng kỳ, nhập điểm hợp lệ. Admin và Student đọc lại điểm từ snapshot chung khi điều hướng hoặc tải lại. Chốt cách làm tươi nếu cần đồng bộ giữa nhiều tab. Admin đổi phân công trong lúc Teacher đang chỉnh thì lần lưu phải từ chối nếu quyền đã mất.
2. Kiểm tra lớp ngoài phạm vi, môn/kỳ sai, ID tự sửa trên URL, chủ nhiệm thử ghi điểm, Student thử xem hồ sơ người khác, hồ sơ chưa liên kết và tài khoản bị khóa. Kiểm tra không đọc/ghi nhầm dữ liệu khi chuyển role.
3. Xác nhận cùng công thức, ngưỡng, rubric thiếu điểm và snapshot báo cáo bất biến sau lần cập nhật điểm/quy định. Kiểm tra lỗi đọc kho, empty state, thao tác bàn phím, một viền focus, cảnh báo rời biểu mẫu và giới hạn Back/Forward hiện có.
4. Đối chiếu trực tiếp Admin, Teacher, Student trên desktop/laptop/mobile. Kiểm tra Sidebar mở/đóng, breadcrumb, responsive bảng/form, vùng cuộn, reduced motion, cách gọi chức năng và loại mã BM/YC/QĐ hoặc nhãn demo khỏi giao diện nghiệp vụ. Kiểm tra đủ 29 URL, direct load, refresh, 404 và loại workspace khỏi build production. Chạy test nghiệp vụ, build, lint và `git diff --check`.

## Dữ liệu cần xác nhận khi review lại Phase 12.1

| Nhu cầu từ frontend | Câu hỏi cho contract dữ liệu và API |
|---|---|
| Định danh và liên kết theo role | Cách backend trả hồ sơ hiện hành, trạng thái khóa và scope từ danh tính đã xác thực. Phase 13 xử lý phiên và xác thực. |
| Phân công | Truy vấn lớp/môn/kỳ theo giáo viên. Chốt hiệu lực chủ nhiệm và phạm vi năm học. Kiểm tra lại quyền ghi trong giao dịch để xử lý thay đổi phân công đồng thời. |
| Roster, điểm và kết quả | DTO tối thiểu cho giáo viên theo lớp và học sinh theo hồ sơ cá nhân. Giữ nullable điểm, chuẩn độ chính xác, công thức và ngưỡng. API lưu lô cần xử lý roster thay đổi và quyền sửa hết hiệu lực. |
| Báo cáo | Ánh xạ phạm vi xem/xuất đã duyệt của Teacher vào API. Chốt dữ liệu hiệu lực phân công và snapshot cần giữ để lọc theo lớp và phục dựng tài liệu an toàn. |
| Danh mục và chính sách | Chốt 9 môn từ tài liệu nghiệp vụ, mapping trạng thái, danh mục kỳ và quy định đang áp dụng. |

Các phát hiện 14.1–14.3 đã được đối chiếu trong [Database & Data Model Audit](../DATABASE_BACKEND_AUDIT.md). [Danh mục API](../API_CONTRACT_INVENTORY.md) ghi các endpoint dùng chung và điểm tích hợp xác thực. Endpoint, schema và các quyết định nghiệp vụ còn mở chờ duyệt.
