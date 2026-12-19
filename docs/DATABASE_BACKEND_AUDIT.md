# Phase 12.1 — Database & Data Model Audit

Bản [đề xuất thiết kế Phase 12.2](DATABASE_DESIGN_DECISIONS.md) ghi các quyết định chờ duyệt. [Nền tảng Phase 12.2](DATABASE_FOUNDATION.md) ghi kết quả mới nhất trên MySQL 8.4.8 biệt lập. Các mục bên dưới là baseline của Phase 12.1.

Review sau Phase 14.3 đã hoàn tất. **Phase 12.2 sẵn sàng chuẩn bị DAL và môi trường kiểm thử biệt lập. Migration và nghiệm thu MySQL đang BLOCKED** cho đến khi kết nối được và các quyết định dưới đây được duyệt. Giữ các mục 1–6 làm baseline cho phần không đổi. Xem [roadmap workspace](design/WORKSPACE_ROADMAP.md) và [danh mục API đề xuất](API_CONTRACT_INVENTORY.md).

**VERIFIED** có bằng chứng trong repository hoặc kết quả lệnh. **INFERRED** là rủi ro suy ra từ source hoặc đề xuất kỹ thuật. **NOT VERIFIED** là điểm cần thêm tài liệu hoặc môi trường. Phạm vi audit tại nhánh `feature/ui-foundation`.

## 1. Kiến trúc và mức độ triển khai

| Lớp | Kết quả | Bằng chứng |
|---|---|---|
| GUI | VERIFIED. React 19, Vite 8, Ant Design 6, React Router 7, Axios đã khai báo. 29 route canonical trong registry. Workspace demo chỉ chạy trong namespace dev. Các phân hệ Admin đọc và ghi cùng snapshot `lhp-sis-academics-v1`. Dashboard dùng dữ liệu học vụ đó. | [client/package.json](../client/package.json), [App.jsx](../client/src/App.jsx), [workspaceRoutes.js](../client/src/routes/workspaceRoutes.js), [AcademicWorkspace.jsx](../client/src/features/admin/academics/AcademicWorkspace.jsx), [adminDashboardData.js](../client/src/features/admin/dashboard/adminDashboardData.js) |
| HTTP | VERIFIED. Express 5.3.0, cors 2.8.6 và mysql2 3.24.6 đã cài. `index.js` có JSON parser, CORS mặc định, listener, `GET /api/health` trả `{ ok: true }` độc lập với MySQL. Truy vấn `SELECT 1` lúc khởi động chỉ ghi log, lỗi kết nối không dừng listener. | [server/index.js](../server/index.js), [server/package.json](../server/package.json) |
| BUS/DAL | VERIFIED. `routes`, `services`, `repositories` chỉ có `.gitkeep`. Chưa có controller, endpoint nghiệp vụ, middleware xác thực/phân quyền, hợp đồng validation, error handler ứng dụng, quản lý giao dịch hoặc logging có cấu trúc. Server chưa có test script. | [server](../server/), [README.md](../README.md) |
| MySQL | VERIFIED. `db.js` tạo pool promise, chờ kết nối, giới hạn 10 kết nối và giữ giá trị ngày dưới dạng chuỗi. Script Node nạp `.env` qua `--env-file`. Mẫu có nhóm `DB_*`, `PORT` và `JWT_SECRET` chưa được code dùng. Chưa validate biến môi trường hoặc đóng pool theo vòng đời server. | [db.js](../server/config/db.js), [.env.example](../server/.env.example), [server/package.json](../server/package.json) |

VERIFIED môi trường Node 26.15.0, npm 11.21.3. Khi chạy server thử, `GET /api/health` trả HTTP 200 và `{ ok: true }`. Thử đọc phiên bản và metadata qua pool hiện tại trả `ECONNREFUSED`. Test nghiệp vụ demo đạt 12/12. NOT VERIFIED phiên bản MySQL, schema, index, dữ liệu và các ràng buộc **đã áp dụng trên máy**. Không chạy DDL hoặc seed. Không có migration versioned trong repository. Báo cáo gốc và ERD không tìm thấy trong repository. Đối chiếu phạm vi qua [Functional Scope](design/FUNCTIONAL_SCOPE.md), [Screen Specification](design/SCREEN_SPECIFICATION.md), [Role Permission Matrix](design/ROLE_PERMISSION_MATRIX.md) và [Navigation Structure](design/NAVIGATION_STRUCTURE.md). NOT VERIFIED nội dung nguyên bản Bảng 2.7, Chương 3–4, danh mục 9 môn và quy tắc làm tròn được duyệt.

## 2. Schema hiện hành theo DDL

Nguồn VERIFIED [database.sql](../server/database.sql). Cả 12 bảng dùng InnoDB. Script tạo `QLHS` với `utf8mb4_unicode_ci` khi chưa có database. PK khai báo đều là `INT AUTO_INCREMENT`. Các cột ngoài PK mặc định trong bảng dưới đây là `NOT NULL`, DDL không khai báo `DEFAULT`. `NULL` được ghi riêng. Các FK đều bỏ mệnh đề `ON DELETE` và `ON UPDATE`, tương ứng hành vi chặn khi còn tham chiếu theo mặc định InnoDB. PK, UNIQUE và index hỗ trợ FK là các đường truy cập theo DDL, không có index bổ sung được khai báo. Kiểm chứng index vật lý trên máy ở 12.2.

| Bảng, mục đích | PK | Cột, FK | Ràng buộc và khoảng trống |
|---|---|---|---|
| `KHOI`, danh mục khối | `MaKhoi` | `TenKhoi VARCHAR(10)` | UNIQUE tên. Số 10–12 xuất phát từ seed. |
| `LOP`, danh mục lớp | `MaLop` | `TenLop VARCHAR(20)`, `MaKhoi INT → KHOI`, `TrangThai VARCHAR(20)` | UNIQUE tên toàn hệ thống. Chưa có CHECK trạng thái, năm học hay FK chủ nhiệm. |
| `HOCSINH`, hồ sơ | `MaHocSinh` | `HoTen VARCHAR(50)`, `GioiTinh VARCHAR(5)`, `NgaySinh DATE`, `DiaChi VARCHAR(100)`, `Email VARCHAR(50)`, `MaLop INT NULL → LOP` | Chưa có CHECK tuổi/giới tính, UNIQUE email hoặc ràng buộc trùng hồ sơ. Một lớp hiện tại, không có lịch sử xếp lớp. |
| `THAMSO`, cấu hình | — | `TuoiToiThieu`, `TuoiToiDa`, `SiSoToiDa` INT. `DiemDatMon`, `DiemDatHocKy` FLOAT | CHECK tuổi tối thiểu > 0, tối đa ≥ tối thiểu, sĩ số > 0, hai điểm 0–10. Không đảm bảo một dòng duy nhất. |
| `MONHOC`, danh mục | `MaMonHoc` | `TenMonHoc VARCHAR(50)`, `TrangThai VARCHAR(20)` | UNIQUE tên. Chưa có miền trạng thái hoặc hiệu lực theo kỳ. |
| `HOCKY`, danh mục kỳ | `MaHocKy` | `TenHocKy VARCHAR(20)` | UNIQUE tên. Chưa gắn năm học. |
| `BANGDIEM`, đầu bảng | `MaBangDiem` | `MaLop INT → LOP`, `MaMonHoc INT → MONHOC`, `MaHocKy INT → HOCKY` | UNIQUE bộ lớp–môn–kỳ. Không phân biệt hai năm. |
| `CTBANGDIEMMON`, từng học sinh | `MaCTBangDiem` | `MaBangDiem INT → BANGDIEM`, `MaHocSinh INT → HOCSINH`, `Diem15Phut` và `Diem1Tiet DECIMAL(4,2) NULL`, `DiemTB DECIMAL(7,4) NULL` | UNIQUE bộ bảng–học sinh. Ba CHECK 0–10 cho điểm có giá trị. Chưa kiểm tra học sinh thuộc lớp của bảng hoặc sự nhất quán giữa điểm nguồn và `DiemTB`. |
| `BAOCAOTKMON`, đầu tổng kết môn | `MaBaoCaoTKMon` | `MaMonHoc INT → MONHOC`, `MaHocKy INT → HOCKY`, `ThoiDiemLap DATETIME` | Nhiều lần lập cùng môn và kỳ được phép. Chưa lưu tên môn, bộ lọc khối hay ngưỡng tại lúc lập. |
| `CTBAOCAOTKMON`, kết quả theo lớp | `MaCTBaoCaoTKMon` | `MaBaoCaoTKMon INT → BAOCAOTKMON`, `MaLop INT → LOP`, `SiSo INT`, `SoLuongDat INT`, `TiLe DECIMAL(5,2)` | UNIQUE bộ báo cáo–lớp. CHECK sĩ số ≥ 0, số đạt trong khoảng 0–sĩ số, tỷ lệ 0–100. Chưa lưu tên lớp, số thiếu/không đạt. CHECK không bảo đảm tỷ lệ khớp mẫu số. |
| `BAOCAOTKHOCKY`, đầu tổng kết kỳ | `MaBaoCaoTKHocKy` | `MaHocKy INT → HOCKY`, `ThoiDiemLap DATETIME` | Nhiều lần lập cùng kỳ được phép. Chưa lưu bộ lọc khối hay ngưỡng tại lúc lập. |
| `CTBAOCAOTKHOCKY`, kết quả theo lớp | `MaCTBaoCaoTKHocKy` | `MaBaoCaoTKHocKy INT → BAOCAOTKHOCKY`, `MaLop INT → LOP`, `SiSo INT`, `SoLuongDat INT`, `TiLe DECIMAL(5,2)` | Cùng miền CHECK và UNIQUE như chi tiết tổng kết môn. Tỷ lệ bắt buộc cả khi sĩ số bằng 0. |

**VERIFIED** chưa có bảng giáo viên, tài khoản, phân công giảng dạy, phân công chủ nhiệm hoặc năm học. `FUNCTIONAL_SCOPE.md` ghi các tên đối chiếu `GIAOVIEN`, `TAIKHOAN`, `PHANCONGGIANGDAY`, `PHANCONGCHUNHIEM` và để ngỏ cấu trúc. **INFERRED** dùng lại `MaHocKy` và `MaLop` giữa nhiều năm sẽ đụng khóa `UQ_BANGDIEM`, trong khi đổi lớp của học sinh làm mất ngữ cảnh roster hiện hành. Xác nhận phạm vi một năm hay nhiều năm từ báo cáo trước khi quyết định schema. Báo cáo nhiều lần trong một kỳ đã thuộc phạm vi.

## 3. Danh mục và quy tắc cần thống nhất

| Loại | VERIFIED | Điểm cần quyết định |
|---|---|---|
| Danh mục môn | [Screen Specification](design/SCREEN_SPECIFICATION.md) ghi tài liệu 9 môn. `academicData.js` hardcode 5 môn mẫu gồm Toán, Ngữ văn, Tiếng Anh, Vật lí, Tin học. `seed.sql` tạo 10 môn, gồm năm môn đó và Hóa học, Sinh học, Lịch sử, Địa lý, Giáo dục công dân. | NOT VERIFIED tên và mã của 9 môn chính thức, lý do seed chọn 10. Lấy danh mục 9 môn từ QĐ hoặc báo cáo đã phê duyệt làm chuẩn, lập bảng đối chiếu theo định danh và tên. Giữ bản ghi có FK và chỉ đổi trạng thái theo quyết định được duyệt. `MH05` demo là Tin học, ID 5 SQL là Hóa học. |
| Khối, lớp, học kỳ | Cùng 3 khối 10–12, 2 kỳ. Demo tạo 6 lớp, SQL seed tạo 9 lớp. SQL có `LOP.TrangThai = 'Dang hoc'` và `MONHOC.TrangThai = 'Dang day'` trong seed. Demo dùng `subjects.active`, `classId` trống cho học sinh chưa xếp, `accounts.locked`. Giáo viên demo không có cột trạng thái. | Dùng danh mục DB đã duyệt sau khi xác nhận trường hợp lớp ngừng hoạt động. Không suy diễn trạng thái học sinh hoặc giáo viên. |
| Cấu hình | Seed và demo thống nhất 15–20, tối đa 40, ngưỡng đạt môn và kỳ đều 5. Seed ghi một dòng `THAMSO` trong giao dịch. | Chốt định danh cấu hình hiện hành, tính duy nhất và quy tắc số thập phân của ngưỡng. |
| Nghiệp vụ và dữ liệu thử | SQL seed có 30 hồ sơ giả lập đều đã xếp lớp, không seed điểm, báo cáo hoặc tài khoản. Demo có 12 học sinh, 2 chưa xếp, 3 giáo viên, điểm mẫu kỳ 1 và tài khoản quản trị minh họa. | Tách reference seed và fixture test. Không dùng snapshot localStorage làm dữ liệu nguồn tự động. |

## 4. Ánh xạ dữ liệu

Backend model dưới đây là tên khái niệm đề xuất. Repository chưa có các model. Dùng quy tắc kiểu, bắt buộc và nullable tại mục 2 khi chuẩn hóa DTO.

| Frontend → Model | Bảng và ánh xạ | Quy tắc chuyển đổi |
|---|---|---|
| `students` → Student | `HOCSINH`: `id → MaHocSinh`, `name → HoTen`, `gender → GioiTinh`, `birth → NgaySinh`, `address → DiaChi`, `email → Email`, `classId → MaLop` | ID do DB cấp, không ép `HS...` thành INT. `'' → NULL` cho lớp chưa xếp. Ngày dùng YYYY-MM-DD. Xác nhận quy tắc email và danh mục giới tính. |
| `classes`, `gradeLevels`, `semesters` → Class, GradeLevel, Term | `LOP(MaLop,TenLop,MaKhoi,TrangThai)`, `KHOI(MaKhoi,TenKhoi)`, `HOCKY(MaHocKy,TenHocKy)` | Resolve level và term qua danh mục. `id` chuỗi `10A1` là ID demo, tên lớp ở SQL. Sĩ số là giá trị tổng hợp. `LOP.TrangThai` chưa dùng trong demo. |
| `subjects` → Subject | `MONHOC`: `id → MaMonHoc`, `name → TenMonHoc`, `active → TrangThai` | Cần mapping trạng thái có miền rõ ràng. Giữ ID ổn định khi đổi tên/ngừng áp dụng. |
| `teachers`, `classes.homeroom`, `assignments` → Teacher, HomeroomAssignment, TeachingAssignment | Chưa có bảng. Hồ sơ gồm `id/name/email`. Chủ nhiệm nối lớp–giáo viên. Giảng dạy nối lớp–môn–kỳ–giáo viên | Ô phân công trống là chưa phân công. Chốt khóa và phạm vi thời gian trước khi thiết kế. |
| `marks` → Gradebook, GradeEntry | Ngữ cảnh `classId/subjectId/term → BANGDIEM.MaLop/MaMonHoc/MaHocKy`. `studentId → CTBANGDIEMMON.MaHocSinh`, liên kết `MaBangDiem`. Cặp điểm → `Diem15Phut/Diem1Tiet`, TB → `DiemTB` | Demo khóa theo học sinh–môn–kỳ. Không suy lớp lịch sử từ `student.classId` hiện tại. Giữ NULL và 0 riêng. Đọc DECIMAL có chuyển kiểu rõ ràng, xử lý precision trước khi so ngưỡng. `empty/partial/complete` tính từ điểm. |
| `reports` → SubjectReport, SemesterReport | `type` chọn cặp bảng tổng kết tương ứng. `id` lấy PK đầu báo cáo, `subjectId → MaMonHoc` với tổng kết môn, `term → MaHocKy`, `createdAt → ThoiDiemLap`. `rows.id/size/pass/rate → MaLop/SiSo/SoLuongDat/TiLe` | Thống nhất UTC giữa ISO và DATETIME. Chưa có chỗ lưu `level`, `thresholds`, tên lớp/môn và số `missing/fail`. Cần giữ thông tin phục dựng snapshot đã duyệt. UI demo cho `rate: null` khi lớp rỗng. |
| `regulations` → AcademicPolicy | `THAMSO`: `minAge/maxAge/capacity/subjectPass/semesterPass → TuoiToiThieu/TuoiToiDa/SiSoToiDa/DiemDatMon/DiemDatHocKy` | Tuổi/sĩ số là số nguyên. Hai ngưỡng độc lập. Công thức do BUS sở hữu. |
| `accounts` → Account | Chưa có bảng. `id/username/name/email/role/profileId/locked` | ADMIN không có hồ sơ học sinh/giáo viên. TEACHER/STUDENT liên kết đúng loại, một hồ sơ một tài khoản. Tách dữ liệu xác thực khỏi DTO hiển thị. |

Bộ lọc tìm kiếm trên màn hình, pagination, modal, trạng thái focus và navigation không lưu vào bảng nghiệp vụ. Bộ lọc khối khi lập báo cáo là ngữ cảnh snapshot, khác với bộ lọc hiển thị danh sách.

## 5. Quy tắc BUS và giao dịch cần chuyển sang server

| Nghiệp vụ | VERIFIED trong source | INFERRED yêu cầu triển khai |
|---|---|---|
| Tiếp nhận | `Students.jsx` kiểm tra lại trước khi ghi. `validateStudent` tính tuổi theo năm, kiểm tra tên, địa chỉ, ngày và trùng tên chuẩn hóa + ngày sinh + giới tính. Hồ sơ đã có giữ ngày sinh cũ khi quy định đổi. Form xử lý email qua input. `newId` dùng UUID rút gọn và không kiểm tra va chạm riêng. | Server validate ngày, giới tính, email, độ dài, chính sách và khóa DB. Chốt xem trùng nhân thân là cảnh báo hay ràng buộc duy nhất trước khi thêm UNIQUE. |
| Xếp lớp | `assignRoster` từ chối lớp sai, học sinh trùng, đã xếp hoặc vượt giới hạn. Hạ sĩ số không di chuyển thành viên. | Khóa lớp đích, tham số và hồ sơ học sinh liên quan theo thứ tự ổn định trong cùng transaction, đọc lại roster và ghi toàn bộ hoặc rollback. FK lớp chỉ bảo vệ tham chiếu. |
| Phân công | `assignTeacher`: một chủ nhiệm mỗi lớp, một lớp mỗi chủ nhiệm trong toàn bộ snapshot. Giảng dạy có một slot lớp–môn–kỳ, có thể thay hoặc bỏ người phụ trách. Môn phải đang áp dụng. | Chốt phạm vi hiệu lực cho chủ nhiệm. Đặt UNIQUE cho slot được duyệt, khóa khi thay và kiểm tra scope. Chủ nhiệm chỉ xem kết quả lớp phụ trách. |
| Điểm | `saveGradeboard` xác thực ngữ cảnh và roster rồi ghi batch. `parseScore` cho dấu chấm/phẩy và nhiều chữ số lẻ. `subjectAverage = (Diem15Phut + 2 × Diem1Tiet) / 3` khi đủ hai điểm. `displayScore` chỉ làm tròn lúc hiển thị tối đa 2 số lẻ. | Lưu đầu bảng và chi tiết trong một transaction. Xử lý race tạo đầu bảng và thay đổi roster. Chốt độ chính xác nhập, thời điểm làm tròn và cách so ngưỡng do DECIMAL SQL giới hạn 2 hoặc 4 số lẻ. Tránh lưu TB lệch điểm nguồn. |
| Báo cáo | `reportDraft` lấy mẫu số toàn lớp, tách thiếu điểm, lớp rỗng có tỷ lệ NULL. `semesterResult` cần đủ mọi môn active, TB kỳ đạt ngưỡng kỳ và từng môn đạt ngưỡng môn. `Reports.jsx` tạo snapshot tại lúc xem trước và sinh ID mới khi lưu. | Tính nhất quán từ cùng bộ roster/điểm/chính sách. Transaction chèn đầu + chi tiết, không cập nhật các bản đã lưu. Xác nhận quy tắc mẫu số, môn áp dụng theo kỳ, ngưỡng và thời điểm snapshot từ tài liệu nghiệp vụ. Danh mục active hiện tại có thể làm đổi kết quả tính lại của kỳ cũ, trong khi snapshot đã lưu giữ nguyên. |
| Quy định, tài khoản | `saveRegulations` ghi cả cấu hình. `accountErrors` kiểm tra trùng email, tên, hồ sơ và role. `saveAccount/setAccountLocked` bảo vệ admin cuối; `accountIdentity` đọc tên/email từ hồ sơ hiện hành. | Chốt nguồn email canonical và xử lý thay đổi email từ hồ sơ để không phá tính duy nhất. Khóa cấu hình khi cập nhật. Serialize khóa/hạ quyền admin trong transaction. Phase 13 xác thực, băm mật khẩu và thu hồi phiên. |

Nguồn: [academicData.js](../client/src/features/admin/academics/academicData.js), [accountData.js](../client/src/features/admin/academics/accountData.js), [Students.jsx](../client/src/features/admin/academics/Students.jsx), [Faculty.jsx](../client/src/features/admin/academics/Faculty.jsx), [Reports.jsx](../client/src/features/admin/academics/Reports.jsx), [seed.sql](../server/seed.sql).

## 6. Ưu tiên xử lý

| Mức | Vấn đề | Hướng giải quyết |
|---|---|---|
| Critical | MySQL trả `ECONNREFUSED`, health hiện không phản ánh readiness. | Khôi phục môi trường và kiểm tra phiên bản, schema/chỉ mục, dữ liệu bằng truy vấn chỉ đọc. Tách liveness và DB readiness, ẩn thông tin nội bộ trong HTTP/log công khai. |
| Critical | Chưa có xác thực và phân quyền dữ liệu. | Giữ API nghiệp vụ trong môi trường dev/test cho tới Phase 13. Mỗi thao tác sau khi tích hợp phải kiểm tra quyền và scope ở server. Không tin role từ request hoặc route frontend. |
| High | 9/5/10 môn, thiếu thiết kế giáo viên/phân công/tài khoản, phạm vi năm học chưa chốt. | Xin bản báo cáo/ERD đã duyệt, chốt danh mục và hiệu lực, giữ FK hiện có. Chỉ viết migration sau khi xác nhận. |
| High | Chưa đủ dữ liệu snapshot, khả năng ghi nhiều dòng `THAMSO`, chưa có transaction BUS. | Chốt cột snapshot tối thiểu, invariant cấu hình, lớp, điểm và admin. Kiểm thử ghi đồng thời và rollback. |
| Medium | Khác kiểu mã, độ dài tên lớp, trạng thái, NULL tỷ lệ, độ chính xác điểm và timezone. | Ghi contract chuyển đổi DTO, giới hạn và test ranh giới. SQL có tên lớp tối đa 20 ký tự, form Quy định cho 30. |
| Medium | CORS mặc định, validation env/request và error mapping chưa có. | Giới hạn origin theo môi trường, dùng SQL tham số hóa và tài khoản DB tối thiểu quyền. Thêm request correlation và log đã lược PII/secrets. |
| Low | README mô tả ba lớp như cấu trúc hiện có, tài liệu UI nghiên cứu còn mô tả Quy định/Tài khoản theo phase cũ. | Dùng tài liệu audit làm điểm vào kỹ thuật và hiệu chỉnh trạng thái triển khai trong tài liệu liên quan. |

## 7. Đối chiếu sau Phase 14.3

**VERIFIED.** Ba workspace dùng chung kho học vụ. Chrome đã kiểm tra 29 route và các luồng A–F. Chạy lại 22 test nghiệp vụ trong đợt review này. Probe chỉ đọc `SELECT VERSION()` qua pool cấu hình hiện tại vẫn trả `ECONNREFUSED`. Phiên bản và schema thực tế vẫn **NOT VERIFIED**. Kết quả HTTP health ở mục 1 là baseline đã đo trước đó. [Audit frontend 14.3](design/FRONTEND_INTEGRATION_AUDIT.md)

### Ánh xạ bổ sung từ Teacher và Student

Các tên bên dưới là model/thuộc tính dự kiến. Giữ tên cột SQL hiện hành theo mục 2 và ánh xạ gốc ở mục 4.

| Miền | Đọc/ghi từ ba workspace | Khoảng trống cần xử lý |
|---|---|---|
| Hồ sơ học sinh và roster | Admin ghi `HOCSINH` và `MaLop`. Teacher đọc mã/tên, lớp và điểm trong phạm vi. Student lấy hồ sơ cá nhân, lớp hiện tại và thông tin liên hệ của chính mình. | Giữ `MaLop NULL` cho chưa xếp. Nếu cần lưu lịch sử xếp lớp, xác định khóa học sinh–lớp–hiệu lực. Không dùng `MaLop` hiện tại để gán lớp cho điểm lịch sử. DTO roster của giáo viên không mặc định trả địa chỉ/email. |
| Hồ sơ giáo viên | Admin quản lý mã, tên, email. Teacher đọc hồ sơ của mình. Student chỉ cần tên giáo viên chủ nhiệm và bộ môn của lớp, theo kỳ khi có. | Thiết kế `GIAOVIEN` với định danh ổn định, tên/email, quy tắc duy nhất email. Chưa có căn cứ thêm trạng thái nghiệp vụ giáo viên. |
| Lớp, khối, kỳ, môn | Admin quản lý danh mục. Teacher đọc qua phân công. Student đọc lớp của mình và môn áp dụng để lập bảng kết quả; danh sách giáo viên bộ môn lấy từ slot thuộc lớp/kỳ. | Chuẩn hóa trạng thái `LOP`, `MONHOC`. `HOCKY` chưa có năm/hệ quy chiếu, danh mục môn demo dùng cùng cờ active cho hai kỳ. Xác nhận có cần bộ môn áp dụng theo kỳ trước khi tạo quan hệ mới. |
| Chủ nhiệm | `classes.homeroom` cấp quyền xem roster, các môn và kết quả kỳ của lớp. Một chủ nhiệm mỗi lớp và một lớp mỗi giáo viên trong phạm vi hiệu lực demo. | Đề xuất `PHANCONGCHUNHIEM`, FK lớp và giáo viên, hai ràng buộc duy nhất theo phạm vi hiệu lực. Chốt chu kỳ chủ nhiệm và cách tra cứu quyền lịch sử trước khi khóa schema. Chủ nhiệm không cấp quyền ghi điểm. |
| Giảng dạy | `assignments[slotKey(classId, subjectId, term)]` là một giáo viên phụ trách. Admin thay/gỡ; Teacher đọc và ghi đúng slot; Student đọc tên. | Đề xuất `PHANCONGGIANGDAY`, FK lớp–môn–kỳ–giáo viên, UNIQUE slot theo ngữ cảnh học vụ và chỉ mục tra theo giáo viên/kỳ. Gỡ phân công không xóa bảng điểm. |
| Điểm và kết quả cá nhân | Admin và Teacher ghi `BANGDIEM` + `CTBANGDIEMMON`. Student đọc theo `MaHocSinh` đã xác thực, JOIN đầu bảng để lấy kỳ/môn. Các giá trị TB, đạt, thiếu, tiến độ do BUS tính. | Ràng buộc roster ở thời điểm ghi, kiểm tra phân công trong giao dịch. UNIQUE hiện có chưa ngăn một học sinh có hai dòng cho cùng môn/kỳ qua hai lớp. Chốt bản ghi có hiệu lực trong trường hợp đổi lớp trước khi thêm UNIQUE hoặc cơ chế phân giải. Kiểm chứng chỉ mục đọc theo học sinh/kỳ bằng EXPLAIN. |
| Quy định | Admin ghi; cả ba workspace đọc hoặc nhận kết quả đã tính từ `THAMSO`. | Một dòng hiện hành có định danh cố định và ràng buộc DB. Chốt kiểu số chính xác cho hai ngưỡng và cách xử lý dữ liệu hiện có nếu nhiều dòng. |
| Tài khoản | Admin tạo/sửa/khóa và liên kết hồ sơ. Teacher/Student xác định danh tính từ tài khoản đã xác thực trong production. | Đề xuất `TAIKHOAN`: tên đăng nhập chuẩn hóa duy nhất, vai trò, trạng thái, liên kết FK đúng loại và tối đa một tài khoản mỗi hồ sơ. Ưu tiên ràng buộc theo hai FK nullable và miền role/link thay cho ID đa hình không kiểm tra được. Chốt nguồn email chuẩn để sửa hồ sơ không phá tính duy nhất. Metadata phiên và thông tin xác thực xử lý ở Phase 13. |
| Báo cáo | Admin lập/lưu và đọc snapshot. Teacher đọc/xuất kết quả hiện hành hoặc phần snapshot được phép; Teacher chủ nhiệm mới được đọc tổng kết kỳ của lớp. Student không đọc báo cáo nội bộ. | Hai cặp bảng giữ nguyên tên. Snapshot cần đủ thời điểm, ngữ cảnh kỳ/khối, tên môn/lớp lúc lập, ngưỡng và số liệu từng lớp gồm sĩ số, đạt, thiếu, tỷ lệ. Chốt lưu hay suy ra số không đạt từ snapshot. Lọc từng dòng trước khi trả dữ liệu hoặc dựng PDF; không JOIN lại danh mục hiện tại để thay tên đã chụp. |

Nguồn: [teacherData.js](../client/src/features/teacher/teacherData.js), [studentData.js](../client/src/features/student/studentData.js), [Gradebook.jsx](../client/src/features/admin/academics/Gradebook.jsx), [accountData.js](../client/src/features/admin/academics/accountData.js). `sessionStorage` của selector dev, bản nháp, filter, route, modal và sở thích UI nằm ngoài database nghiệp vụ.

### Quyết định và điều kiện migration

| Chủ đề | Đã xác định | Cần chốt và thời điểm |
|---|---|---|
| Danh mục 5/9/10 | VERIFIED: 5 demo, 10 SQL seed, tài liệu repo ghi 9. ID giữa hai bộ dữ liệu không tương đương. | Chốt tên/mã 9 môn từ tài liệu duyệt trước **migration danh mục/seed chuẩn**. Không tự bỏ môn hoặc ánh xạ bằng số thứ tự. Chưa có báo cáo gốc/ERD để xác minh. |
| Điểm và làm tròn | VERIFIED: 0–10, NULL khác 0. TB môn trọng số 1:2. Demo định dạng tối đa 2 chữ số lẻ, so ngưỡng bằng giá trị chưa làm tròn. SQL lưu hai điểm thành phần 2 lẻ, TB 4 lẻ. | Chốt scale đầu vào, xử lý điểm quá scale, thời điểm làm tròn, so ngưỡng và cách bảo đảm `DiemTB` nhất quán trước migration điểm hoặc contract ghi thật. Giữ công thức hiện hành. |
| Năm học và hiệu lực | VERIFIED: hai kỳ danh mục, chủ nhiệm hiện nằm trên lớp, giảng dạy có kỳ, dữ liệu snapshot có thể lưu nhiều lần. | Chốt phạm vi một năm/nhiều năm, hiệu lực roster và phân công trước khi khóa các khóa nghiệp vụ. Chỉ thêm năm học/lịch sử roster nếu có căn cứ. Quyền đọc báo cáo quá khứ theo phân công hiện tại hay tại thời điểm lập cần duyệt trước khi mở truy cập Teacher trên dữ liệu thật. |
| Snapshot và lớp rỗng | VERIFIED: mỗi lần lưu tạo bản mới, cập nhật điểm/quy định giữ nguyên bản đã lưu. Demo dùng tỷ lệ `null` nếu sĩ số = 0, SQL `TiLe NOT NULL`. | Chốt cột snapshot tối thiểu, thời điểm chụp, dữ liệu cũ thiếu metadata, timezone và khả năng lưu `TiLe NULL` khi sĩ số 0 trước migration báo cáo. Đề xuất phân biệt không có mẫu số với tỷ lệ 0% của lớp có học sinh. |
| `THAMSO` | VERIFIED: tuổi 15–20, sĩ số 40, hai ngưỡng 5 mặc định. Không có khóa singleton. | Chốt khóa dòng cấu hình cố định và kế hoạch xử lý 0/nhiều dòng trước migration `THAMSO`. Giữ nguyên hai ngưỡng độc lập. |
| MySQL | VERIFIED: probe chỉ đọc vẫn `ECONNREFUSED`. | Blocker thực tế cho baseline DB đang dùng, migration và nghiệm thu DAL. Có thể chuẩn bị thiết kế và test fixture độc lập. Chưa biết version, index và dữ liệu đã áp dụng. |
| Tài khoản, vai trò | VERIFIED: ba role `ADMIN`, `TEACHER`, `STUDENT`; Giáo vụ dùng ngữ cảnh Admin trong demo. | Chốt FK, nguồn email và bảo vệ ADMIN cuối trước migration account. Cách cấp mật khẩu, thời hạn phiên và chính sách thu hồi thuộc Phase 13. Chỉ tách quyền Giáo vụ khi có đặc tả được duyệt. |

### Giao dịch và thao tác đồng thời

Trước khi áp migration, cần xác minh DB đích và chốt các khóa, ràng buộc và quy tắc chuẩn hóa có liên quan tới migration đó. Định dạng PDF, cursor/phân trang cuối, cách làm tươi UI, thiết kế phiên chi tiết và quyền Giáo vụ mở rộng có thể trì hoãn tới phase tương ứng. Hoãn mở truy cập báo cáo lịch sử cho Teacher trên dữ liệu thật nếu quy tắc hiệu lực chưa được duyệt.

- **Tiếp nhận / xếp lớp.** Kiểm tra chính sách tại thời điểm ghi. Serialize các lần xếp cùng lớp qua khóa dòng lớp, đọc lại sĩ số, khóa hồ sơ theo thứ tự ổn định và từ chối toàn bộ nếu trùng hoặc vượt sĩ số. Xét cập nhật chính sách đồng thời trong cùng thứ tự khóa.
- **Phân công / điểm.** Serialize thay đổi slot với kiểm tra quyền ghi điểm. Khóa hoặc xác thực phiên bản phân công, roster và dòng điểm trong cùng transaction. Giải quyết tranh chấp tạo đầu bảng bằng UNIQUE. Lưu điểm theo lô hoặc rollback. Dùng version để từ chối bản sửa cũ thay cho kiểm tra mảng bản nháp ở frontend.
- **Báo cáo.** Đọc roster, điểm, danh mục và chính sách từ một ngữ cảnh nhất quán. Server phát hành snapshot xem trước có thời hạn hoặc kiểm tra phiên bản nguồn khi lưu. Chèn đầu và chi tiết nguyên tử. Chống gửi lặp do retry nhưng giữ mỗi lần lập chủ động thành một bản mới.
- **Quy định / tài khoản.** Cập nhật cấu hình một lần theo version. Đổi liên kết hoặc khóa/hạ quyền Admin trong transaction có khóa chung cho invariant Admin hoạt động cuối cùng. Phase 13 thu hồi phiên theo trạng thái đã commit. Không dựa vào kiểm tra đếm Admin ở client.

## 8. Kế hoạch Phase 12.2–12.6 và Phase 13

| Phase | Phạm vi và điều kiện hoàn tất |
|---|---|
| **12.2 — Database Foundation & DAL** | Xác minh kết nối, baseline dữ liệu và `information_schema` chỉ đọc. Chốt các quyết định mục 7 theo phạm vi migration. Tái sử dụng pool/skeleton, lập repository và transaction helper dùng chung, chuẩn bị migration bổ sung có backup, preflight/postflight. Kiểm chứng FK/UNIQUE/CHECK, NULL, DECIMAL và truy vấn theo scope ở MySQL biệt lập. |
| **12.3 — Business Logic Layer** | Viết service cho ba vai trò, nhận actor từ ranh giới xác thực, lọc theo bản ghi trước khi trả dữ liệu, giữ nguyên công thức và giao dịch ở mục 7. Dùng fixtures và test A–F làm chuẩn parity. |
| **12.4 — REST API Layer** | Chốt DTO, validation, lỗi, pagination, version và idempotency theo [danh mục API](API_CONTRACT_INVENTORY.md). Chỉ chạy nghiệp vụ trong dev/test trước khi có bảo vệ Phase 13. |
| **12.5 — Frontend–Backend Integration** | Đổi adapter theo capability, dùng cùng nguồn cho cả ba workspace. Tích hợp trong môi trường test có actor kiểm soát, giữ 29 route, UI và ý nghĩa trạng thái. Dữ liệu demo giữ riêng; không tự nhập vào database. |
| **12.6 — Integration Testing** | Chạy MySQL + API + ba frontend theo A–F. Kiểm thử quyền âm, truy cập ID khác, cạnh tranh xếp lớp/ghi điểm/hạ quyền Admin, rollback, retry, metadata snapshot và hồi quy 29 route. |
| **13 — Authentication & RBAC** | Gắn danh tính thật vào actor context, xác thực session, trạng thái khóa và hồ sơ liên kết. Triển khai bảo mật mật khẩu/phiên, scope từng bản ghi và kiểm thử thu hồi. Đây là điều kiện mở workspace và API nghiệp vụ trên production. |

Phase 12.1 Review dừng ở tài liệu. Các quyết định schema và nghiệp vụ ở mục 7 đang chờ duyệt.
