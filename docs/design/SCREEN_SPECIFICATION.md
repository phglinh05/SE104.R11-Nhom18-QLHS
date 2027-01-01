# Screen Specification

Workspace sai vai trò trong dev hiển thị màn hình từ chối truy cập và liên kết về Hub. URL không tồn tại có trạng thái 404 trong giao diện. HTTP status phụ thuộc hosting.

**TS SIS** (Hệ thống thông tin học sinh / Student Information System) là thương hiệu chính thức của đề tài **Quản lý học sinh**. Bản giao diện đã duyệt được đối chiếu qua route đang chạy.

## Trạng thái

- **APPROVED DESIGN REFERENCE** · Bản giao diện đã được duyệt làm tham chiếu.
- **PROPOSED** · Có đặc tả nghiệp vụ hoặc định hướng bố cục trong handoff.
- **NOT DESIGNED** · Chưa có thiết kế trực quan riêng.
- **IMPLEMENTED** · Giao diện đã có trong source.
- **NOT IMPLEMENTED** · Chưa có UI nghiệp vụ trong source.

## Danh mục màn hình

| Màn hình | Phạm vi UI và nghiệp vụ | Thiết kế | Triển khai |
|---|---|---|---|
| Landing Page | Công khai. Header, hero và CTA đăng nhập | APPROVED DESIGN REFERENCE | IMPLEMENTED tại `/` |
| Authentication Modal | Mở tại `/`. Ảnh trường và một form đăng nhập nội bộ | APPROVED DESIGN REFERENCE | IMPLEMENTED UI, xác thực backend chưa triển khai |
| Dashboard Admin | Tổng quan toàn hệ thống, bảng điểm, báo cáo và InstitutionalResourceHub bằng mock data | APPROVED DESIGN REFERENCE | IMPLEMENTED UI tại `/dev/admin/dashboard` chỉ khi chạy dev. URL cũ chuyển hướng |
| Dashboard Giáo viên | Tổng quan theo phân công lớp, môn, học kỳ và tiến độ nhập điểm | Dải số liệu và sổ học vụ theo Admin | IMPLEMENTED UI tại `/dev/teacher/dashboard` |
| Trang chủ Học sinh | Hồ sơ tóm tắt, lớp, chủ nhiệm, tổng hợp học kỳ và tiến độ từng môn | Dải số liệu và sổ học vụ theo Admin | IMPLEMENTED UI tại `/dev/student/dashboard` |
| YC1 · Tiếp nhận học sinh | Nhập từng hồ sơ hoặc import Excel, kiểm tra tuổi, in hoặc lưu PDF | Biểu mẫu học vụ và xem trước từng dòng | Ở phiên thật, tạo hồ sơ và tài khoản học sinh trong cùng giao dịch |
| YC2 · Lập danh sách lớp | BM2, chọn lớp, xếp học sinh, kiểm tra sĩ số tối đa, lưu danh sách. In ngoài phạm vi | Sổ lớp và xếp lớp hai vùng | IMPLEMENTED UI và dữ liệu demo |
| Hồ sơ học sinh | Tìm theo mã, họ tên, lớp. Xem điểm theo học kỳ trong hồ sơ cá nhân | Hồ sơ học vụ Swiss Editorial | IMPLEMENTED UI và dữ liệu demo. Phase 10.2 bỏ BM3 độc lập khỏi phạm vi sản phẩm |
| YC4 · Nhận bảng điểm môn | BM4, chọn lớp/môn/học kỳ, nhập điểm 15 phút, 1 tiết và cuối kỳ theo số cột của quy định, hiện TB môn, kiểm tra theo điểm tối thiểu và tối đa. Giữ trạng thái điểm chưa nhập | Sổ bảng điểm và lưới nhập điểm | IMPLEMENTED UI và dữ liệu demo |
| YC5.1 · Tổng kết môn | BM5.1, lập, lưu, xem lại, in hoặc lưu PDF. Lập mới giữ nguyên bản đã lưu | Văn bản học vụ và kho lưu trữ chung | IMPLEMENTED UI và dữ liệu demo |
| YC5.2 · Tổng kết học kỳ | BM5.2, lập, lưu, xem lại, in hoặc lưu PDF. Lập mới giữ nguyên bản đã lưu | Văn bản học vụ và kho lưu trữ chung | IMPLEMENTED UI và dữ liệu demo |
| YC6 · Thay đổi quy định | Tuổi, sĩ số và lớp học, môn học, điểm đạt môn, điểm đạt học kỳ | Trang cấu hình | IMPLEMENTED UI và dữ liệu demo |
| Quản lý giáo viên và phân công | Admin quản lý giáo viên, phân công giảng dạy và chủ nhiệm | Sổ hồ sơ, bảng chủ nhiệm và ma trận giảng dạy | IMPLEMENTED UI và dữ liệu demo |
| Danh mục môn học | Xem, thêm, đổi tên và thay đổi trạng thái áp dụng | Danh mục Editorial | IMPLEMENTED UI và dữ liệu demo |
| Quản lý tài khoản | Admin quản lý tài khoản ba vai trò | Bảng quản trị và biểu mẫu tài khoản | IMPLEMENTED UI và dữ liệu demo, xác thực backend chưa triển khai |
| Kết quả học tập, Lớp của tôi và Hồ sơ cá nhân | Bảng điểm chỉ đọc và tổng hợp học kỳ, sĩ số và tên giáo viên phụ trách, hồ sơ cá nhân và tài khoản liên kết | Sổ học vụ và hồ sơ dùng chung | IMPLEMENTED UI và dữ liệu demo. Quyền xuất kết quả cá nhân chưa xác định |

Xem [UI Guidelines](UI_GUIDELINES.md) để chọn mẫu bố cục và [Component Guide](COMPONENT_GUIDE.md) để chọn component. Điểm chưa nhập không quy đổi thành 0.

Sáu màn hình Giáo viên và bốn màn hình Học sinh dùng kho học vụ chung và hồ sơ liên kết với tài khoản của phiên hiện tại. Công cụ đăng nhập tài khoản thử nằm tại Developer Resource Hub trong dev. Xem [roadmap hoàn thiện workspace](WORKSPACE_ROADMAP.md).

Resource Hub của Admin có bản xem trước bổ sung dữ liệu cho HS001 và lớp 10A1. Kết quả học tập hiển thị tình trạng từng học kỳ. Lớp của tôi hiển thị các môn đang áp dụng và trạng thái chưa phân công nếu thiếu giáo viên.

## Phạm vi theo vai trò

Ba vai trò **ADMIN, TEACHER và STUDENT** đã được duyệt. Xem [ma trận quyền](ROLE_PERMISSION_MATRIX.md) cho quyền và giới hạn dữ liệu, [cấu trúc điều hướng](NAVIGATION_STRUCTURE.md) cho menu và [phạm vi nghiệp vụ](FUNCTIONAL_SCOPE.md) cho YC1–YC6, chức năng mở rộng và nội dung ngoài phạm vi. Xác thực và phân quyền chưa được triển khai.

## Đối chiếu hiện trạng và xác nhận

- Frontend có Landing Page và Authentication Modal tại `/`, Gallery và ba workspace qua MainLayout ở chế độ dev. Các phân hệ Admin dùng cùng một kho localStorage. Xem [route và bộ lọc](NAVIGATION_STRUCTURE.md). Backend có `GET /api/health`, schema có 12 bảng nghiệp vụ và Phase 01 ghi nhận MySQL `ECONNREFUSED`.
- YC1–YC6 mô tả phạm vi của báo cáo đồ án. Các mã truy vết nằm trong tài liệu kỹ thuật. Workspace demo hỗ trợ in hồ sơ học sinh và in hoặc xuất PDF báo cáo tổng kết. Quy định và Tài khoản khả dụng qua `/dev/admin/regulations` và `/dev/admin/accounts`. Source chưa có API nghiệp vụ hoặc xác thực và phân quyền backend. Ghi nhớ và khôi phục mật khẩu chưa kết nối backend.
- Quy định dùng chung với tiếp nhận, xếp lớp, hồ sơ lớp, danh mục môn và báo cáo mới. Đổi ngưỡng giữ nguyên báo cáo đã lưu. Tài liệu nêu 9 môn và 2 học kỳ. Demo có 5 môn và SQL có 10 môn. Giao diện sử dụng danh mục hiện hành của kho demo và giữ 2 học kỳ.
- Tài khoản giáo viên và học sinh lấy thông tin từ hồ sơ liên kết. Tài khoản demo chỉ lưu dữ liệu quản trị và trạng thái khóa. Phân quyền thực tế, cấp mật khẩu, thu hồi phiên khi khóa và đảm bảo duy nhất khi có thao tác đồng thời cần backend.
- Data Router dùng `useBlocker` cho liên kết nội bộ, Back/Forward và đăng xuất khi có bản nháp. Chuyển ngữ cảnh biên tập dùng cùng kiểu hộp thoại xác nhận. Refresh và đóng tab dùng `beforeunload`.
