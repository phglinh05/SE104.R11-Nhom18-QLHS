# Phase 14.3 — Cross-role Integration & Frontend Audit

Tài liệu này ghi nhận hiện trạng tại Phase 14.3. Bộ chọn hồ sơ trên Header sau đó được thay bằng phiên tài khoản thử tại Developer Resource Hub. [Điều hướng hiện tại](NAVIGATION_STRUCTURE.md)

Phạm vi là frontend dev của TS SIS. Ma trận đã duyệt dùng ba role `ADMIN`, `TEACHER`, `STUDENT`. Các thao tác “Người quản lý/Giáo vụ” trong kịch bản được kiểm tra qua Admin hiện tại. Chưa có role, phiên đăng nhập hoặc phạm vi dữ liệu riêng cho Giáo vụ. Giữ 29 canonical routes và Design System v3.0.

## Route completion matrix

Các đường dẫn dưới đây chạy với tiền tố `/dev`. Kiểm tra bằng Chrome với bản ghi mẫu ở các route động, ở 1280, 1366, 1440 và 1920px, Sidebar mở và thu gọn. Tất cả render nội dung nghiệp vụ, Breadcrumb theo registry và mục sidebar active. Test direct URL sai role và ID được tách khỏi kiểm tra render này.

| Workspace | Route canonical | Trạng thái |
|---|---|---|
| Admin tổng quan | `/admin/dashboard` | PASS |
| Admin học sinh | `/admin/students`, `/admin/students/new`, `/admin/students/:id`, `/admin/students/:id/edit` | PASS |
| Admin lớp | `/admin/classes`, `/admin/classes/assign`, `/admin/classes/:id` | PASS |
| Admin giáo viên và môn | `/admin/teachers`, `/admin/teachers/assignments`, `/admin/subjects` | PASS |
| Admin điểm | `/admin/grades`, `/admin/grades/entry` | PASS |
| Admin báo cáo | `/admin/reports`, `/admin/reports/subject`, `/admin/reports/semester`, `/admin/reports/:id` | PASS |
| Admin quản trị | `/admin/regulations`, `/admin/accounts` | PASS |
| Giáo viên | `/teacher/dashboard`, `/teacher/classes`, `/teacher/students`, `/teacher/grades`, `/teacher/reports`, `/teacher/profile` | PASS |
| Học sinh | `/student/dashboard`, `/student/grades`, `/student/class`, `/student/profile` | PASS |

Registry xác định canonical và dev path. Ba workspace đều vào màn hình nghiệp vụ từ `DevWorkspaceRoutes`. Production chỉ nạp giao diện công khai. Kiểm tra theo luồng các liên kết xếp lớp, hồ sơ, bảng điểm và lịch sử báo cáo. Kiểm tra từng tổ hợp bộ lọc và mọi liên kết phụ nằm ngoài độ phủ của browser script. [Registry](../../client/src/routes/workspaceRoutes.js) · [Routes dev](../../client/src/pages/dev/DevWorkspaceRoutes.jsx) · [App](../../client/src/App.jsx)

## Component inventory

| Thành phần | Áp dụng |
|---|---|
| MainLayout, Sidebar, Header, Breadcrumbs | Các role dùng chung shell, collapse, padding và token. Teacher/Student dùng chung selector hồ sơ trên Header. Sidebar thứ cấp hiện theo metadata Admin. |
| Heading, AcademicToolbar, AcademicLedger, SelectField | Dùng chung giữa workspace nghiệp vụ. Ledger giữ Academic Navy, density, phân trang và cuộn trong bảng. Dashboard giữ mẫu KPI chung khi phù hợp với nội dung role. |
| GradeGrid và guard bản nháp | Admin và Teacher dùng cùng lưới. Teacher truyền quyền ghi và roster đã lọc; kết quả Student dùng ledger chỉ đọc. |
| Ant Design Input, Button, Alert, Popconfirm, ReportPreviewModal | Điều khiển, xác nhận, lỗi, tải và xem PDF dùng giao diện hiện hành. Drawer nghiệp vụ chưa được sử dụng. |
| EmptyState, ErrorState, token và CSS Modules | Dùng chung empty/error, một viền focus Academic Navy cho input/selector và cấu trúc responsive hiện tại. |

Tái sử dụng hook `useAcademicSnapshot` để duy trì một cơ chế đồng bộ. Giữ riêng selector theo phạm vi và các màn hình vốn khác nghiệp vụ. [Component Guide](COMPONENT_GUIDE.md)

## Quyền và kho dữ liệu

| Nghiệp vụ | ADMIN | TEACHER | STUDENT |
|---|---|---|---|
| Hồ sơ và lớp | Quản lý học sinh, lớp và roster | Đọc hồ sơ học tập cần thiết theo phân công hoặc chủ nhiệm | Hồ sơ và lớp của mình |
| Phân công | Quản lý bộ môn và chủ nhiệm | Đọc phạm vi được phân công | Đọc tên giáo viên phụ trách lớp mình |
| Điểm | Ghi điểm cho roster hợp lệ | Chỉ ghi slot lớp–môn–kỳ đang được giao. Chủ nhiệm xem kết quả lớp mình | Chỉ đọc điểm cá nhân |
| Báo cáo | Lập, lưu, xem, in, tải snapshot | Xem/xuất kết quả giới hạn tới dòng lớp và môn được phép, không ghi snapshot | Ngoài phạm vi |
| Quy định, tài khoản | Quản lý, bảo vệ Admin đang hoạt động cuối cùng | Ngoài phạm vi | Ngoài phạm vi |

Kho duy nhất là `lhp-sis-academics-v1`. Admin ghi học sinh, lớp, giáo viên, môn, phân công, quy định, tài khoản và snapshot qua `AcademicWorkspace`. Teacher ghi điểm vào cùng nguồn sau khi kiểm tra lại hồ sơ, phân công và roster. Student chỉ lấy projection cá nhân. Sự kiện storage cập nhật các tab cùng origin; hồ sơ dev lưu theo role trong `sessionStorage`. Router, selector và lệnh ghi đều có kiểm tra phù hợp phạm vi demo. [Ma trận quyền](ROLE_PERMISSION_MATRIX.md) · [Data store](../../client/src/features/admin/academics/academicData.js) · [Account data](../../client/src/features/admin/academics/accountData.js)

## Phát hiện và xử lý

| Mức | Vấn đề | Xử lý |
|---|---|---|
| Critical | JSON lỗi hoặc sai hình dạng có thể bị thay bằng seed khi Admin ghi vào một số module. | Chặn ghi cho mọi module Admin, cùng hàng rào của Teacher. Hiển thị lỗi và cho thử đọc lại. Không ghi đè dữ liệu hỏng. |
| High | Tab Admin đã mở có thể giữ dữ liệu cũ sau thao tác từ tab khác. | Dashboard, AcademicWorkspace và dev identity dùng chung hook theo dõi storage. |
| High | Bản nháp điểm đề cập một hàng đã được sửa ở tab khác. | Ghi nhận giá trị gốc khi bắt đầu sửa hàng. Kiểm tra đối chiếu khi lưu và từ chối toàn bộ lô nếu hàng đã thay đổi. Giữ bản nháp để người dùng xử lý. |
| Medium | Đăng xuất Admin và rời trang khi có bản xem trước báo cáo chưa lưu có thể bỏ dữ liệu đang nhập. | Áp dụng cùng guard dùng cho form/lưới đối với đăng xuất và bản xem trước. Các phần được lưu thành công vẫn điều hướng theo luồng cũ. |
| Medium | Browser Back/Forward có thể bỏ bản nháp khi chuyển giữa entry lịch sử của SPA. | BrowserRouter hiện hành không hỗ trợ blocker cho POP qua data-router API. Giữ xác nhận điều hướng nội bộ, đổi hồ sơ, đăng xuất và `beforeunload`; chuyển router cần review riêng. |
| Low | Bảng điểm hoặc PDF trên màn hình hẹp có thể cần cuộn ngang trong vùng nội dung. | Backlog tinh chỉnh bề rộng cột và độ dễ đọc bản xem trước, giữ thiết kế đã duyệt. |

## Kiểm thử và bàn giao

| Workflow | Kết quả thực tế |
|---|---|
| A · Tiếp nhận, xếp lớp và liên kết tài khoản | **PASS** Chrome. Admin tạo hồ sơ, xếp lớp và liên kết tài khoản. Học sinh đọc lớp đúng, Giáo viên đọc học sinh trong lớp phụ trách. |
| B · Phân công | **PASS** Chrome. Admin gán giáo viên bộ môn và chủ nhiệm. Tab Học sinh đọc tên đúng. Sau khi thu hồi, route bảng điểm của Giáo viên từ chối ngữ cảnh cũ. |
| C · Bảng điểm | **PASS** Chrome nhiều tab. Điểm 0, điểm trống, đầu vào sai, lưu lô và TB môn được kiểm tra. Admin và Student nhận cập nhật từ Teacher. Hủy đổi danh tính/điều hướng và thu Sidebar giữ bản nháp. Xung đột một hàng từ phiên khác khiến cả lô bị từ chối. |
| D · Quy định | **PASS** Chrome lưu tuổi, sĩ số và hai ngưỡng, hiển thị lớp vượt giới hạn và cập nhật trạng thái kết quả Student. Test nghiệp vụ xác minh hiệu lực tuổi/sĩ số khi tiếp nhận và xếp lớp. |
| E · Báo cáo | **PASS** Chrome tạo tổng kết môn và kỳ, xem trước, gọi in, tạo bản in PDF và tải PDF vào thư mục tạm. PDF Giáo viên có ngữ cảnh lớp được phép; Student không có quyền route báo cáo. Snapshot lưu trước giữ nguyên sau lần đổi quy định. Test tự động đối chiếu snapshot sau sửa điểm. |
| F · Tài khoản | **PASS** Chrome. Tạo tài khoản liên kết, khóa/mở khóa và chặn khóa Admin cuối. Tab Student đang mở mất quyền xem khi tài khoản bị khóa. |

- **PASS** 22/22 test nghiệp vụ, bao gồm regression Admin và bổ sung liên vai trò, bảo toàn snapshot, cạnh tranh cập nhật hàng điểm và kho lỗi.
- **PASS** Chrome 29/29 route tại bốn độ rộng, hai trạng thái Sidebar, kiểm tra focus viền Academic Navy, điều hướng lưới bằng phím mũi tên và sự kiện `beforeunload` khi có bản nháp.
- **PASS** Build production và lint frontend.
- **PASS** Khi dữ liệu localStorage hỏng, các tab đang mở nhận trạng thái lỗi. Mở lại route Admin vẫn giữ nguyên dữ liệu lỗi để tránh ghi đè.
- **NOT TESTED** Hộp thoại chrome khi đóng tab vật lý và toàn bộ thời điểm hiển thị loading. Browser Back/Forward nội bộ vẫn có giới hạn như trên.
- **Giới hạn dev** `localStorage` không cung cấp transaction liên tab. Phát hiện thay đổi trước khi ghi bảo vệ bản nháp điểm trong tình huống các lần lưu đến lần lượt. Không bảo đảm tuần tự hóa hai tiến trình ghi cùng thời điểm. Dữ liệu ở các origin hoặc trình duyệt khác nhau độc lập.

## Các điểm chuyển sang review Phase 12.1 và Phase 13

- Tách liveness/readiness và xác minh schema MySQL. Đối chiếu danh mục môn, hiệu lực năm/kỳ và phân công chủ nhiệm theo đặc tả đã chốt.
- Xác thực danh tính từ phiên server. Mỗi API kiểm tra role/quyền cụ thể và scope bản ghi. Đặc biệt kiểm tra lại khi ghi điểm, xuất báo cáo, sửa liên kết tài khoản hoặc khóa/hạ quyền Admin.
- Dùng transaction cho xếp lớp, lưu điểm, lưu báo cáo và bảo vệ Admin cuối cùng. Chốt chiến lược kiểm tra phiên bản hoặc khóa ghi và cơ chế refresh giữa các phiên.
- Tách dữ liệu báo cáo lịch sử khỏi kết quả hiện hành. Xác định scope theo hiệu lực phân công và API tạo bản xuất đã lọc. Giữ snapshot và bảo đảm lịch sử không tính lại khi đổi điểm hoặc quy định.
- Chốt cách phân biệt Người quản lý/Giáo vụ trong backend nếu nghiệp vụ yêu cầu. Frontend hiện thực thi ba role đã duyệt. [Database audit](../DATABASE_BACKEND_AUDIT.md)
