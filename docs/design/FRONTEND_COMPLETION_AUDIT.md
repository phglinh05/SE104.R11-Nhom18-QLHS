# TS SIS — Frontend Completion Checkpoint

Đợt kiểm tra ngày 16/12/2026 trên `feature/ui-foundation`. Phạm vi và quyền được đối chiếu với [đặc tả màn hình](SCREEN_SPECIFICATION.md), [phạm vi nghiệp vụ](FUNCTIONAL_SCOPE.md), [ma trận quyền](ROLE_PERMISSION_MATRIX.md), [Design System](DESIGN_SYSTEM.md) và [UI Guidelines](UI_GUIDELINES.md). Báo cáo đồ án nguyên bản và ERD không có trong repository ở đợt kiểm tra này. Các biểu mẫu được đối chiếu với đặc tả đang lưu.

**Mốc sẵn sàng** · 29/29 route mở được trong Chrome với fixture tách biệt. Kết quả mở route xác nhận màn hình render, còn mức xác minh thao tác được ghi riêng. Workspace hiện dùng phiên và dữ liệu demo. Checkpoint chưa phải nghiệm thu của người dùng.

## A. Inventory và truy vết

**COMPLETE** áp dụng cho phần UI cụ thể đã kiểm chứng. **DEMO ONLY** dùng kho hoặc phiên thử. **PARTIAL** có chức năng còn thiếu. **NOT IMPLEMENTED** chưa có. **BROKEN** là hành vi sai đã xác định. **NOT VERIFIED** là phạm vi chưa kiểm tra. **BACKEND DEPENDENT** là điều kiện tích hợp thật.

Các đường dẫn dưới đây tương đối với `/dev/{role}/` trừ khi ghi rõ. Danh sách lấy từ [route registry](../../client/src/routes/workspaceRoutes.js).

| Workspace | Màn hình | Yêu cầu, dữ liệu, validation và quyền | Implementation / bằng chứng / phần thiếu | Source chính |
| --- | --- | --- | --- | --- |
| Công khai | `/` | Tên TS SIS, ảnh trường, mở đăng nhập | COMPLETE cho mở Landing và modal. Kiểm tra không tràn ngang ở sáu chiều rộng. Chất lượng từng khung animation NOT VERIFIED trong đợt này | LandingPage |
| Công khai | Login Modal | Tên đăng nhập, mật khẩu, hiện/ẩn, ghi nhớ và quên mật khẩu | PARTIAL. Chrome kiểm chứng validation trống, toggle, gửi bằng Enter và thông báo chưa kết nối. Xác thực, ghi nhớ, khôi phục và điều hướng thật BACKEND DEPENDENT | AuthModal, LoginForm |
| Công cụ dev | `/dev`, `/dev/components` | Chọn tài khoản thử, phiên theo tab, tài khoản hoạt động và hồ sơ liên kết. Gallery trình diễn shared UI | Hub DEMO ONLY. Gallery có source. Các trạng thái tương tác của Gallery NOT VERIFIED trong đợt này. Production không đăng ký các route này | DevWorkspaceRoutes, useDevIdentity, ComponentGallery |
| Admin | `dashboard` | KPI, tác vụ, tiến độ điểm, báo cáo, Hub và dữ liệu xem thử | DEMO ONLY. Render, Sidebar và overflow dashboard đã kiểm tra. Tất cả bộ lọc KPI NOT VERIFIED | AdminDashboard |
| Admin | `students` | YC3, tra cứu theo mã, tên, lớp. Xem kết quả theo kỳ trong hồ sơ | DEMO ONLY. Route đã mở. BM3 độc lập NOT IMPLEMENTED theo quyết định sản phẩm | Students |
| Admin | `students/new` | YC1/BM1, hồ sơ và tuổi theo quy định. Kiểm tra trường bắt buộc và hồ sơ trùng | DEMO ONLY. Test tuổi, trùng và thay đổi quy định. Tương tác in từ hồ sơ mới NOT VERIFIED | Students, validateStudent |
| Admin | `students/:id` | Hồ sơ và kết quả theo kỳ, in hồ sơ; Admin xem toàn trường | DEMO ONLY. Chrome mở hồ sơ fixture. Nội dung từng bản in NOT VERIFIED | Students, AcademicDocument |
| Admin | `students/:id/edit` | Cập nhật hồ sơ; dữ liệu đầu vào và trường lỗi | DEMO ONLY. Route đã mở, test validation dùng chung. Hủy khi Back/Forward còn thiếu | Students |
| Admin | `classes` | YC2/BM2, danh mục, sĩ số và chủ nhiệm | DEMO ONLY. Route đã mở, test sĩ số và quy định | Classes |
| Admin | `classes/assign` | Chọn lớp và học sinh chưa có lớp. Từ chối trùng, đã xếp, vượt sĩ số | DEMO ONLY. Test xếp lớp, biên sĩ số và lỗi bảo toàn snapshot. In danh sách ngoài phạm vi đặc tả | Classes, assignRoster |
| Admin | `classes/:id` | Danh sách lớp, học sinh, môn và liên kết hồ sơ | DEMO ONLY. Chrome mở 10A1 | Classes |
| Admin | `teachers` | Tìm, xem, thêm/sửa hồ sơ, email duy nhất | DEMO ONLY. Route đã mở, xác minh nghiệp vụ hồ sơ qua source. Các thao tác CRUD trên Chrome NOT VERIFIED | Faculty |
| Admin | `teachers/assignments` | Giảng dạy theo lớp–môn–kỳ; chủ nhiệm theo lớp; liên kết Bảng điểm | DEMO ONLY. Test phân công/chủ nhiệm. Đợt QA ma trận trước đã thử 9/12 môn, lưu lỗi và giữ kích thước. Lượt này mở route | Faculty, assignTeacher |
| Admin | `subjects` | Thêm, sửa, trạng thái áp dụng; bảo toàn lịch sử | DEMO ONLY. Route đã mở, test lịch sử điểm và báo cáo | Subjects, saveSubject |
| Admin | `grades` | YC4/BM4, tra cứu số ô đủ/chưa đủ theo lớp, môn, kỳ | DEMO ONLY. Route đã mở, test phân biệt 0 và chưa nhập | Gradebook |
| Admin | `grades/entry` | YC4/BM4, nhập 15 phút và 1 tiết, miền 0–10, tính TB môn, chặn ghi đè dựa trên baseline | DEMO ONLY. Mở lớp/môn/kỳ fixture. Test lỗi điểm và trùng cập nhật. Pending mạng BACKEND DEPENDENT | GradeGrid, checkGradeDraft |
| Admin | `reports` | YC5, lọc và tra cứu snapshot, trạng thái trống | DEMO ONLY. Route đã mở. Tất cả tổ hợp lọc NOT VERIFIED | Reports |
| Admin | `reports/subject` | YC5.1/BM5.1, ngưỡng môn, mẫu số sĩ số, lớp rỗng | DEMO ONLY. Route đã mở; test tỷ lệ, ngưỡng và tính bất biến snapshot | Reports, reportDraft |
| Admin | `reports/semester` | YC5.2/BM5.2, mọi môn áp dụng đạt và đủ điểm | DEMO ONLY. Route đã mở; test các môn thiếu, ngưỡng kỳ và mẫu số | Reports, semesterResult |
| Admin | `reports/:id` | Đọc lại snapshot cũ, in và xuất PDF | DEMO ONLY. Chrome mở snapshot fixture, in ra PDF và bấm Tải PDF. Đã xác nhận tệp tải có chữ ký PDF và tên theo quy ước. Lỗi xuất tệp NOT VERIFIED | Reports, ReportPreviewModal, adminReportPdf |
| Admin | `regulations` | YC6, tuổi, sĩ số và ngưỡng đạt; kiểm tra miền giá trị | DEMO ONLY. Route đã mở và test quy định mới không đổi báo cáo cũ | Regulations, saveRegulations |
| Admin | `accounts` | Tên đăng nhập, vai trò, email, hồ sơ liên kết, khóa/mở; bảo vệ Admin cuối | DEMO ONLY. Route đã mở; kiểm tra giới hạn tài khoản bằng test, lưới email giữ vị trí theo source. Nghiệm thu form trực quan từng trạng thái NOT VERIFIED | Accounts, accountData |
| Giáo viên | `dashboard` | Phạm vi được phân công theo kỳ, bảng điểm cần hoàn thành | DEMO ONLY. Render, Sidebar, overflow và test selector | TeacherWorkspace, teacherScope |
| Giáo viên | `classes` | Lớp được phân công, phân biệt quyền theo môn/chủ nhiệm | DEMO ONLY. Route và scope test đạt; toàn bộ chế độ truy vấn NOT VERIFIED trực quan | TeacherWorkspace, teacherScope |
| Giáo viên | `students` | Tra cứu/xem đúng phạm vi lớp và môn | DEMO ONLY. Route và scope test đạt. Hồ sơ ngoài phạm vi phải bị từ chối | TeacherWorkspace, teacherData |
| Giáo viên | `grades` | YC4, lưu điểm đúng lớp–môn–kỳ, quyền chủ nhiệm chỉ xem | DEMO ONLY. Route và test lưu từ chối ngoài phân công đạt. Không gọi API | TeacherWorkspace, GradeGrid |
| Giáo viên | `reports` | Tổng kết môn/kỳ và lịch sử giới hạn theo phân công. Không sửa snapshot chính thức | DEMO ONLY. Route và test lọc rows xuất báo cáo đạt. Các luồng xuất riêng theo vai trò NOT VERIFIED trong Chrome | TeacherWorkspace, teacherReportRows |
| Giáo viên | `profile` | Hồ sơ liên kết của chính mình | DEMO ONLY, chỉ đọc. Route đã mở | TeacherWorkspace, sessionIdentity |
| Học sinh | `dashboard` | Lớp, chủ nhiệm, tiến độ điểm của chính mình | DEMO ONLY. Render, Sidebar, overflow và test dữ liệu hồ sơ | StudentWorkspace, studentView |
| Học sinh | `grades` | Tự xem kết quả theo kỳ, điểm 0/điểm thiếu, trạng thái đạt | DEMO ONLY. Route và test kết quả liên vai trò đạt. Quyền xuất cá nhân chưa chốt | StudentWorkspace, studentView |
| Học sinh | `class` | Lớp của mình, sĩ số, chủ nhiệm và danh sách môn/giáo viên | DEMO ONLY. Route và test lớp/phân công đạt | StudentWorkspace, studentView |
| Học sinh | `profile` | Hồ sơ chỉ đọc, tài khoản liên kết | DEMO ONLY. Route đã mở và test danh tính đạt | StudentWorkspace, sessionIdentity |

[Business tests](../../client/src/features/admin/academics/crossRole.test.js) kiểm tra dữ liệu xuyên vai trò ở mức hàm nghiệp vụ. Tổng cộng 29/29 test đạt, gồm phạm vi quyền, điểm 0 và chưa nhập, ngưỡng, tuổi, sĩ số, lỗi batch, và không ghi đè snapshot. Build, lint và `git diff --check` đạt.

Chrome kiểm tra chuỗi trên kho dữ liệu tách biệt: Admin bị từ chối vì tuổi, tiếp nhận lại với ngày sinh hợp lệ, xếp lớp, tạo hai tài khoản và phân công; Giáo viên đăng nhập thử, nhập sai điểm rồi lưu 0 và 9; Học sinh đăng nhập thử và thấy TB môn 6; Admin lập báo cáo môn, lưu snapshot và in thành PDF. Không thay đổi kho của người dùng.

## Điều hướng, chất lượng hiển thị và trạng thái bất đồng bộ

| Chủ đề | Trạng thái và ưu tiên |
| --- | --- |
| Shared Sidebar | Đã giảm khoảng branding, padding đầu và khoảng cách nhóm bằng token. Giữ divider đầu menu và trước Hệ thống, căn item và màu active theo cấu hình cũ. Chrome đã mở và thu gọn ở cả ba vai trò. |
| Font/bố cục | Source Sans 3 và thang nội bộ từ Admin. Dashboard ba vai trò và Login Modal kiểm tra overflow ở 1920, 1440, 1366, 1280, 768 và 390 px. Cả 29 route render và không tràn ngang viewport ở 1440 và 390 px. Tab order toàn hệ thống, tương phản toàn bộ, zoom và mọi modal/drawer tại mọi chiều rộng NOT VERIFIED (P2). |
| Tương phản đã đo | Active trên Light Navy `#e8eff6` chuyển từ Heritage Gold `#d8b56d` (1,68:1) sang token `--color-accent-text-on-light: #82601f` (4,97:1). Heritage Gold trên Academic Navy đạt 7,46:1. Chữ phụ và placeholder `#58677b` đạt 4,97:1 trên Light Navy. Các số đo áp dụng cho cặp màu đã nêu. |
| Lỗi giao diện đã báo cáo | Form tài khoản dùng lưới, gắn label/error và vùng email hồ sơ cố định theo source. Dropdown/bộ lọc trong ma trận đã qua QA trước; tất cả dropdown ở các route khác NOT VERIFIED. Teacher và Student dùng “Kết quả học tập”. Toolbar Teacher tách lựa chọn riêng cho lịch sử và tổng kết, còn điều hướng nghiệp vụ ở sidebar phụ. Ma trận dùng editor tại chỗ và toast để giữ chiều cao. |
| Sai route/sai vai trò | Public catch-all trước đây trống, đã thêm 404. Dev role mismatch đã có màn hình từ chối thay vì chuyển hướng im lặng. 29 route nghiệp vụ giữ nguyên. Production chưa có workspace được bảo vệ. |
| Guard và danh tính | Dev session kiểm tra vai trò, khóa và hồ sơ liên kết. Teacher/Student không lấy danh tính từ URL. Refresh giữ phiên tab; đăng xuất về Hub. Tài khoản không khả dụng làm mất phiên thử. Hết hạn phiên và thu hồi trên nhiều thiết bị BACKEND DEPENDENT. |
| Dữ liệu chưa lưu | React Router DOM 7.18.6 dùng Data Router để cung cấp `useBlocker` cho cả liên kết nội bộ và Back/Forward. Route và layout dùng lại cấu hình cũ. Guard Ant Design được chia sẻ với đổi ngữ cảnh. Đăng xuất chỉ xóa phiên sau khi điều hướng được phép. Refresh và đóng tab dùng `beforeunload` do trình duyệt quản lý. |
| Loading/refresh/empty | `AsyncReadState` ghép Loading/Empty/Error để hiển thị lần tải đầu, refresh giữ dữ liệu hiện có, dữ liệu rỗng, lọc rỗng, lỗi mạng/máy chủ với retry, 404/401/403. Khi lỗi truy cập, nội dung đang giữ được ẩn. Nối từng workspace với API còn BACKEND DEPENDENT. |
| Save pending/success/failure | `createSubmission` nhận callback ghi, báo pending, khóa gửi trùng, phân loại lỗi và báo thành công sau khi callback hoàn tất. Kênh lỗi 400/422 giữ metadata trường, 409 là xung đột. Form giữ dữ liệu vì chỉ caller quyết định thay draft sau thành công. GradeGrid và các workspace hiện vẫn dùng lưu demo đồng bộ. |

## Điểm tích hợp Phase 12.5 và 13

| Điểm hiện tại | Phần cần thay thế hoặc nối vào API |
| --- | --- |
| `academicData.readAcademicData`, `useAcademicSnapshot` | Tập trung đọc/ghi localStorage trong DAL demo và hook đồng bộ qua event. Dùng hợp đồng đọc theo màn hình, invalidate/refetch sau mutation và phiên bản bản ghi. UI hiện nhận cả snapshot, phụ thuộc các tập `students/classes/teachers/subjects` và khóa ghép `marks/assignments`. |
| `AcademicWorkspace.save`, `useDevIdentity.save`, `ReviewDataDialog` | Save nhận updater đồng bộ. Các form dùng kết quả Boolean hoặc throw. Chuyển sang hợp đồng pending/success/failure và lỗi theo trường, kèm chống gửi trùng và giữ draft. Fixture review tiếp tục chỉ ở dev. |
| `academicData`, `teacherData`, `studentData`, `accountData` | Chuyển validation, tính điểm, báo cáo chính thức, phiên bản và scope sang server. Frontend có thể giữ kiểm tra nhập liệu hoặc hiển thị kết quả dự kiến. |
| `AuthModal`, `useDevIdentity`, `DevWorkspaceRoutes` | Phase 13 cấp principal/role từ server, xử lý 401, 403, expiry, logout và khóa tài khoản. Route guard frontend hỗ trợ UX. Server quyết định quyền truy cập bản ghi. |
| Snapshot và PDF | API trả snapshot đã cố định và dữ liệu trong phạm vi. UI render, in hoặc xuất theo đặc tả hiện hành. Xem [API inventory](../API_CONTRACT_INVENTORY.md) và [database audit](../DATABASE_BACKEND_AUDIT.md). |

## B. Việc frontend còn lại trước khi xác nhận hoàn tất

- Luồng xuyên vai trò đã kiểm chứng đến PDF in. Thao tác tải PDF từ chi tiết snapshot cũng đã được kiểm tra riêng.
- **P2** · Nghiệm thu từng bộ lọc, form, modal/drawer, lỗi xuất tệp, keyboard/focus và tương phản trên các viewport mục tiêu. Bổ sung harness async cho các hợp đồng đã chọn. **P3** · Tinh chỉnh thẩm mỹ nhỏ sau nghiệm thu.

## C. Việc hoàn tất sau khi có backend

- Phase 12.2–12.6 · Xác nhận MySQL, quy tắc dữ liệu mở, DAL, BUS, API, đồng thời và lưu snapshot thật. Sau đó nghiệm thu trạng thái mạng, refresh, pending/lỗi và khôi phục.
- Phase 13 · Xác thực, phân quyền cấp bản ghi, cấp/đổi mật khẩu, thu hồi phiên, khóa tài khoản và mở workspace được bảo vệ trong production.

## Bàn giao hardening

| Phạm vi | Kết quả |
| --- | --- |
| Điều hướng và bản nháp | **VERIFIED** trên Chrome cho Back, Forward, hủy và xác nhận, đăng xuất, đổi học kỳ, tải lại và đóng tab. Đã xác nhận hộp thoại Chrome ở refresh/close và giữ lại bản nháp khi chọn ở lại. Luồng lưu hồ sơ và snapshot chạy tiếp mà không bị guard chặn. |
| Màu và bàn phím | **VERIFIED** cho vòng Tab và Shift+Tab trong Login Modal, Enter, Escape, trả focus về nút mở và reduced motion. Landing dùng inert khi modal mở. Nền sidebar phụ giữ nguyên; cặp màu được ghi ở bảng tương phản. Audit mọi widget, screen reader và tương phản theo toàn bộ tổ hợp giao diện **NOT TESTED**. |
| Async UI và Login | **VERIFIED** trên fixture biệt lập cho pending, chặn gửi trùng, sai thông tin, tài khoản khóa, phiên hết hạn, lỗi mạng, lỗi trường và giá trị giữ lại. Read boundary đã kiểm tra retry, refresh giữ dữ liệu và 403 ẩn dữ liệu cũ. Nối trạng thái vào toàn bộ workspace còn **PARTIAL**, phụ thuộc hợp đồng Phase 12.5. |
| Hợp đồng tích hợp | Phase 12.5 dùng `AsyncReadState`, `getOperationError` và `createSubmission` làm giao diện dùng chung. Phase 13 truyền callback `authenticate(values)` và mã `sessionError` cho `AuthModal`. Callback xử lý thiết lập phiên khi thành công hoặc reject lỗi có HTTP status, code và fields. Frontend hiện chỉ cung cấp UI và fixture để kiểm chứng. |
| Regression | **VERIFIED** 29 test nghiệp vụ và 3 test async. Luồng Admin → Giáo viên → Học sinh → Admin và in PDF đã chạy lại. Chrome mở 29/29 route ở 1440 và 390 px. Production preview từ chối Hub, Gallery và workspace ở các URL dev đã thử. Lint, build và kiểm tra diff đạt. Vite báo chunk JavaScript chính khoảng 599 kB trước gzip. |

**Sẵn sàng về frontend cho Phase 12.2.** Các quyết định dữ liệu và môi trường trong [Database & Backend Audit](../DATABASE_BACKEND_AUDIT.md) vẫn là điều kiện để bắt đầu phần backend tương ứng.
