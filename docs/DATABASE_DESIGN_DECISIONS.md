# Phase 12.2 — Đề xuất thiết kế cơ sở dữ liệu TS SIS

Tài liệu này ghi proposal và quyết định nghiệp vụ. Xem [nền tảng đã triển khai](DATABASE_FOUNDATION.md) và [ERD vật lý được trích từ MySQL](DATABASE_DATA_DICTIONARY.md) để đối chiếu khác biệt và kết quả kiểm thử trên schema biệt lập.

**Trạng thái lúc lập đề xuất** · DDL và seed trong repository đã được đối chiếu. Probe MySQL lúc chuẩn bị trả `ECONNREFUSED`. Kết quả gần nhất trên MySQL 8.4.8 biệt lập và tình trạng quyền của instance cũ nằm trong tài liệu nền tảng ở trên.

Nguồn nghiệp vụ gồm [Database & Backend Audit](DATABASE_BACKEND_AUDIT.md), [API Contract Inventory](API_CONTRACT_INVENTORY.md), [Frontend Completion Audit](design/FRONTEND_COMPLETION_AUDIT.md), [Workspace Roadmap](design/WORKSPACE_ROADMAP.md), [Screen Specification](design/SCREEN_SPECIFICATION.md), [ma trận quyền](design/ROLE_PERMISSION_MATRIX.md), [DDL](../server/database.sql) và [seed](../server/seed.sql). Hồ sơ đồ án gốc và danh sách chín môn được duyệt chưa tìm thấy trong các tệp repository đã kiểm tra.

## 1. Baseline từ source

Có **12 bảng InnoDB** trong DDL `QLHS`, cấu hình mặc định `utf8mb4_unicode_ci`. Mười một bảng có PK `INT AUTO_INCREMENT`. `THAMSO` chưa có PK. Cột không ghi nullable trong bảng dưới đây mặc định bắt buộc. DDL chưa khai báo cascade. Seed dành cho schema mới, có 3 khối, 9 lớp, 10 môn, 2 kỳ, 30 học sinh giả lập đã xếp lớp và một dòng tham số. Seed không có bảng điểm hay báo cáo.

| Bảng | Mục đích và phạm vi | PK | FK và quan hệ | Constraints hiện có | Thay đổi đề xuất |
| --- | --- | --- | --- | --- | --- |
| `KHOI` | Khối lớp, Admin danh mục; T/S đọc theo lớp | `MaKhoi` | 1:N với `LOP` | UNIQUE `TenKhoi` | Giữ bảng và ID; xác minh tên chuẩn khi đối chiếu |
| `LOP` | Lớp, xếp lớp và thống kê, cả A/T/S theo phạm vi | `MaLop` | `MaKhoi → KHOI`, mỗi lớp thuộc một khối | UNIQUE `TenLop` toàn cục; `TrangThai` chuỗi | Gắn năm học, duy nhất tên theo năm, kiểm soát trạng thái và khóa phiên bản khi sửa |
| `HOCSINH` | Hồ sơ tiếp nhận, Admin ghi; T đọc theo phân công; S đọc hồ sơ của mình | `MaHocSinh` | `MaLop → LOP`, nullable, nhiều học sinh mỗi lớp | Chưa có UNIQUE email/nhân thân, kiểm tra tuổi ở nghiệp vụ | Chuyển nguồn lớp sang `XEPLOP`, giữ `MaLop` trong giai đoạn chuyển; không thêm UNIQUE nhân thân khi chưa duyệt |
| `THAMSO` | Quy định tuổi, sĩ số, điểm đạt; Admin sửa | Không có | Được đọc khi tiếp nhận, xếp lớp và tính kết quả | CHECK tuổi dương, min ≤ max, sĩ số dương, hai ngưỡng 0–10; ngưỡng FLOAT | PK hằng 1, ngưỡng DECIMAL và version; xác minh dữ liệu trước khi thu hẹp kiểu |
| `MONHOC` | Danh mục môn; Admin quản lý, T/S đọc trong kỳ | `MaMonHoc` | 1:N với `BANGDIEM` và báo cáo môn | UNIQUE `TenMonHoc`; `TrangThai` chuỗi | Giữ ID, chuẩn hóa trạng thái sau kiểm kê, bổ sung hiệu lực theo kỳ |
| `HOCKY` | Kỳ của bảng điểm và báo cáo | `MaHocKy` | 1:N với `BANGDIEM` và hai đầu báo cáo | UNIQUE `TenHocKy` toàn cục | Gắn năm học, số thứ tự 1/2, UNIQUE theo năm và số kỳ, trạng thái đóng/mở |
| `BANGDIEM` | Đầu sổ lớp–môn–kỳ; A/T ghi theo quyền | `MaBangDiem` | `MaLop → LOP`, `MaMonHoc → MONHOC`, `MaHocKy → HOCKY` | UNIQUE lớp–môn–kỳ | Giữ khóa nghiệp vụ, ràng buộc đồng nhất năm và môn của kỳ, thêm version cho ghi lô |
| `CTBANGDIEMMON` | Điểm nguồn theo học sinh, S tự xem | `MaCTBangDiem` | `MaBangDiem → BANGDIEM`, `MaHocSinh → HOCSINH` | UNIQUE bảng–học sinh, hai điểm `DECIMAL(4,2)`, TB `DECIMAL(7,4)`, đều nullable và CHECK 0–10 | FK ghép kiểm tra roster đúng lớp/kỳ; điểm nguồn là chuẩn tính; bảo toàn TB cũ trong giai đoạn đối soát |
| `BAOCAOTKMON` | Snapshot môn theo kỳ; A lập, T xem phạm vi | `MaBaoCaoTKMon` | `MaMonHoc → MONHOC`, `MaHocKy → HOCKY` | `ThoiDiemLap DATETIME` bắt buộc; nhiều snapshot mỗi môn/kỳ | Giữ PK và số lần lập; thêm ngữ cảnh ghi, tên môn và ngưỡng snapshot |
| `CTBAOCAOTKMON` | Số liệu môn theo lớp | `MaCTBaoCaoTKMon` | `MaBaoCaoTKMon → BAOCAOTKMON`, `MaLop → LOP` | UNIQUE báo cáo–lớp; CHECK sĩ số ≥ 0, số đạt ≤ sĩ số và tỷ lệ 0–100. Tỷ lệ `DECIMAL(5,2) NOT NULL` | Lưu nhãn lớp, số thiếu, kiểm tra cùng năm; tỷ lệ nullable và quy tắc dữ liệu cũ bên dưới |
| `BAOCAOTKHOCKY` | Snapshot kết quả học kỳ; A lập, T chủ nhiệm xem phạm vi | `MaBaoCaoTKHocKy` | `MaHocKy → HOCKY` | `ThoiDiemLap DATETIME` bắt buộc; nhiều snapshot mỗi kỳ | Giữ PK; thêm ngữ cảnh, danh mục áp dụng và ngưỡng snapshot |
| `CTBAOCAOTKHOCKY` | Số liệu kết quả kỳ theo lớp | `MaCTBaoCaoTKHocKy` | `MaBaoCaoTKHocKy → BAOCAOTKHOCKY`, `MaLop → LOP` | UNIQUE báo cáo–lớp; CHECK sĩ số, số đạt, tỷ lệ như bảng chi tiết môn | Dùng cùng quy tắc snapshot lớp và tỷ lệ nullable |

Nguồn model là [academicData](../client/src/features/admin/academics/academicData.js), [accountData](../client/src/features/admin/academics/accountData.js), [dashboardData](../client/src/features/admin/dashboard/adminDashboardData.js), [teacherData](../client/src/features/teacher/teacherData.js), [studentData](../client/src/features/student/studentData.js), [useAcademicSnapshot](../client/src/features/admin/academics/useAcademicSnapshot.js), [useDevIdentity](../client/src/pages/dev/useDevIdentity.js) và [reviewData](../client/src/pages/dev/reviewData.js). Ba workspace dùng chung snapshot demo. Teacher lọc lớp và môn từ phân công, chủ nhiệm chỉ đọc nếu thiếu slot giảng dạy. Student dựa vào hồ sơ của chính tài khoản. Khi tích hợp, các kiểm tra phạm vi này thuộc service, áp dụng cả đọc trực tiếp theo ID, lưu lô, PDF và tổng số.

## 2. Ma trận 15 quyết định

| # | Hiện tại, yêu cầu và mâu thuẫn | Đề xuất và phương án thay thế | Tác động frontend, lịch sử, ERD/báo cáo | Migration và duyệt |
| --- | --- | --- | --- | --- |
| 1. Môn 5/9/10 | Demo có 5 môn, đặc tả nói 9, SQL seed có 10. Chưa có tên/mã 9 môn chính thức. `MH05` demo là Tin học, SQL ID 5 là Hóa học | Giữ `MONHOC` và ID. Duyệt bảng đối chiếu theo định danh/tên, lưu tập môn áp dụng trong `MONHOCKY`. Phương án tạm cho fixture là giữ đúng 10 môn seed trong DB kiểm thử | UI lấy danh mục từ kỳ thay vì hardcode. Kết quả quá khứ dùng tập môn lịch sử, tên snapshot được giữ. ERD thêm quan hệ N:N kỳ–môn cấp trường | Chỉ thêm cấu trúc trước. Chờ danh mục gốc, phạm vi theo khối nếu có và bảng map trước backfill, không xóa môn dư khi có FK |
| 2. Độ chính xác | Demo nhận dấu chấm/phẩy và nhiều chữ số lẻ; SQL điểm nguồn chỉ 2 số lẻ, TB có 4 | Giữ `DECIMAL(4,2)` điểm nguồn; BUS chuẩn hóa dạng nhập rồi báo lỗi trường nếu vượt hai số lẻ, không cắt ngầm. TB tính từ nguồn, có thể giữ projection 4 số lẻ để tương thích. Phương án khác tăng scale nếu đặc tả yêu cầu | UI hiển thị lỗi 422 cạnh ô, giữ 0 khác NULL. Giữ số cũ và đối soát TB lưu. ERD làm rõ TB là thuộc tính dẫn xuất | Kiểm kê TB lệch hoặc có TB khi thiếu điểm. Duyệt giới hạn nhập và cách ánh xạ TB cũ trước đổi contract |
| 3. Làm tròn | Demo so ngưỡng trên kết quả tính, trình bày tối đa hai số lẻ. Lấy TB SQL đã làm tròn để xét đạt có thể đổi kết quả sát ngưỡng | Giữ công thức `(15 phút + 2 × 1 tiết) / 3`; chỉ tính khi đủ hai điểm. So ngưỡng bằng số chính xác, dùng tử số nguyên theo đơn vị 0,01. TB kỳ giữ trung bình đều của TB môn và điều kiện từng môn đạt. Làm tròn half-up một lần ở hiển thị hai số lẻ. Phương án khác xét theo số đã hiển thị làm đổi phân loại | Ví dụ 4,99 và 5,00 hiển thị 5,00 nhưng TB chính xác dưới 5. DTO trả trạng thái của server độc lập với số hiển thị. Báo cáo cũ giữ trạng thái đã lưu | Không cập nhật snapshot. So sánh fixture sát ngưỡng, kiểm tra ví dụ trên. Duyệt quy tắc hiển thị và xét đạt trước phát hành |
| 4. Năm học | Không có entity, hai kỳ toàn cục làm khóa lớp–môn–kỳ trùng khi dùng nhiều năm | Thêm `NAMHOC` với năm bắt đầu, năm kết thúc, trạng thái. `LOP` và `HOCKY` đều thuộc một năm. Phương án một năm chỉ phù hợp DB dùng một lần | API nhận năm/kỳ thật, có thể giữ lựa chọn mặc định phía UI trong rollout. ERD lưu lớp và kỳ tách theo từng năm. Tên kỳ có thể lặp | Duyệt năm chính xác cho nguồn cũ và cách chọn năm hiện hành. Không suy năm từ ngày sinh, tên lớp, timestamp hoặc ngày hiện tại |
| 5. Lớp và lịch sử | Demo `classId` và SQL `MaLop` chỉ phản ánh một lớp. FK của điểm không kiểm tra roster | Thêm `XEPLOP`, một lớp/học sinh/kỳ, có thể đổi lớp ở kỳ sau. Gắn chi tiết điểm với roster đúng lớp và kỳ bằng FK ghép. Phương án có chuyển giữa kỳ cần mô hình khoảng hiệu lực và quy tắc chuyển điểm riêng | UI đọc lớp theo kỳ, hồ sơ chưa xếp không có dòng roster. Mã học sinh giữ nguyên. Báo cáo dùng roster của kỳ. ERD không dùng `HOCSINH.MaLop` cho điểm lịch sử | Backfill từ bằng chứng lớp–kỳ, giữ `MaLop` trong giai đoạn chuyển. Duyệt có cần chuyển giữa kỳ hay không và cách chốt trường hợp legacy thiếu roster |
| 6. Phạm vi học kỳ | Demo dùng chuỗi `1/2`; DDL dùng tên duy nhất toàn trường. Điểm, môn và báo cáo cần kỳ cụ thể | `HOCKY` thuộc năm, `SoKy IN (1,2)`, UNIQUE năm–số kỳ. `termId` định danh thật. Đóng kỳ khóa ghi và cố định tập môn. Phương án tra theo năm + số kỳ, vẫn resolve PK ở service | Adapter từ bộ chọn I/II sang `termId`; PDF và báo cáo ghi nhãn kỳ/năm tại lúc lập. Ràng buộc FK ghép chặn lớp của năm khác | Backfill map ID cũ → kỳ đích. Duyệt lịch, năm mặc định, quyền đóng/mở lại và hiệu lực đổi môn đang diễn ra |
| 7. Chủ nhiệm | Demo giữ trên lớp, một GV một lớp, dùng cho cả hai kỳ. SQL chưa có | Thêm `PHANCONGCHUNHIEM` theo lớp của năm. Một lớp có một GV, một GV tối đa một lớp trong cùng năm. Nếu có thay đổi giữa kỳ và cần giữ người cũ theo kỳ, phương án thay thế định danh lớp–kỳ | UI vẫn nhận tên chủ nhiệm của lớp. Quyền xem kết quả của lớp, không tự cấp quyền ghi điểm. Lịch sử giữa các năm giữ theo lớp. Đổi giữa năm theo mô hình năm sẽ đổi phạm vi toàn năm | Duyệt có cần lịch sử đổi chủ nhiệm trong năm và ai được đọc dữ liệu kỳ cũ. Không suy phân công từ tên hoặc log demo |
| 8. Giảng dạy | Demo một GV/slot lớp–môn–kỳ, có thay hoặc bỏ gán. SQL chưa lưu | `PHANCONGGIANGDAY` khóa slot lớp–môn–kỳ, GV nullable khi bỏ, version chống ghi đè. Bảng điểm tham chiếu lớp/kỳ/môn và không phụ thuộc tên GV. Có thể thêm lịch sử revision nếu chính sách yêu cầu truy xuất các lần đổi trong cùng slot | UI phân biệt chưa gán và GV hiện hành. Teacher chỉ ghi khi đang sở hữu slot và kỳ mở. Điểm và snapshot cũ không đổi khi đổi GV. Slot các kỳ cũ được giữ | Chỉ backfill từ nguồn được duyệt. Chốt quyền đọc báo cáo lịch sử và nhu cầu truy vết thay người giữa kỳ |
| 9. Giáo viên | Demo có ID, tên, email, kiểm tra trùng email; DDL chưa có hồ sơ | Thêm `GIAOVIEN` với PK, tên, email, khóa email chuẩn hóa duy nhất và version. Phương án dùng mã nhân sự làm business key bổ sung khi có nguồn xác thực | DTO tiếp tục `id/name/email`. Phân công giữ FK kể cả khi hồ sơ không còn sử dụng. Báo cáo lịch sử không phụ thuộc email hiện hành | Chưa nhập ba hồ sơ demo. Duyệt nguồn danh sách thật, định danh, trùng email và độ dài |
| 10. Tài khoản | Demo có ba role, trạng thái khóa và bảo vệ Admin cuối. Chưa có mật khẩu hay bảng SQL | Thêm `TAIKHOAN` metadata, trạng thái, version, username/email chuẩn hóa duy nhất. `PasswordHash` nullable cho tài khoản chưa cấp, quy tắc đăng nhập và phiên chốt ở Phase 13. Phương án tách bảng credential ở Phase 13 nếu cần vòng đời độc lập | Dev session tiếp tục phục vụ prototype. DTO chỉ trả metadata hợp lệ. Các FK actor phục vụ truy vết, giữ được khi khóa tài khoản | Chốt tạo Admin đầu tiên qua kênh nội bộ, chuẩn hóa username/email và auth Phase 13. Không nhập tài khoản demo làm tài khoản production |
| 11. Link tài khoản–hồ sơ | Student/Teacher lấy tên và email từ hồ sơ, Admin tự quản lý metadata. Một hồ sơ/một tài khoản | Hai FK nullable có UNIQUE riêng, CHECK tổ hợp theo role. T/S đọc tên từ hồ sơ và giữ email chuẩn hóa tài khoản như projection duy nhất toàn hệ thống, cập nhật cùng transaction khi hồ sơ đổi email. Phương án chỉ UNIQUE username nếu không cần email duy nhất toàn cục | `profileId` DTO vẫn dùng chung theo role. Thay link hoặc khóa làm hết quyền, backend xác minh lại mỗi yêu cầu. ERD hiện rõ hai quan hệ 0..1 riêng | Kiểm kê xung đột email và liên kết trùng, duyệt quy tắc email rồi mới enforce. Thu hồi phiên khi đổi liên kết theo Phase 13 |
| 12. Singleton `THAMSO` | DDL có CHECK nhưng nhận nhiều dòng; demo có quy định hiện hành | PK `Id=1` và CHECK `Id=1`, tham số nguyên, ngưỡng `DECIMAL(4,2)`, version. Provisioning tạo một dòng và quyền ứng dụng không cho xóa. Khi chốt kỳ, lưu hai ngưỡng cùng version áp dụng vào `HOCKY`; report luôn lưu metadata riêng. Phương án có bảng phiên bản chính sách khi cần truy vết mỗi lần sửa | Form giữ năm trường hiện tại. Preview kỳ mở dùng chính sách hiện hành; kỳ đã đóng dùng chính sách đã chốt. Đổi quy định không sửa snapshot hay roster đã lưu | Duyệt dòng authoritative nếu có nhiều/không có dòng và cách chốt ngưỡng kỳ cũ. Không chọn theo thứ tự vật lý |
| 13. Snapshot báo cáo | Demo lưu lần xem trước, tên, ngưỡng, số đạt/thiếu/không đạt, lớp và thời điểm. DDL cũ thiếu nhiều thuộc tính | Giữ hai cặp bảng hiện có. Lưu đầu và chi tiết bất biến từ preview server nhất quán. Snapshot giữ năm/kỳ/môn/khối, nhãn lớp, ngưỡng, số liệu và ngữ cảnh danh mục. Mỗi lần lập thật có ID riêng. Phương án JSON nguyên khối thuận tiện tái xuất nhưng kém rõ khi lọc lớp | HTML/PDF cùng nguồn snapshot. T chỉ nhận hàng đúng scope và tính lại tổng hiển thị từ hàng được phép. Metadata thiếu ở legacy ghi nhận là chưa biết, không tái dựng từ danh mục mới | Duyệt ngữ nghĩa preview hết hạn/xung đột, cách xử lý dữ liệu legacy và yêu cầu tái xuất từng byte. Không tính lại snapshot cũ |
| 14. `TiLe` lớp rỗng | Demo trả NULL; DDL yêu cầu số. Không có mẫu số ở lớp rỗng | `TiLe=NULL` khi sĩ số 0; lớp có học sinh dùng tỷ lệ số đạt trên toàn sĩ số, lưu hai số lẻ half-up. Phương án giữ 0 và thêm cờ hiển thị làm có hai nghĩa cho 0 | DTO/PDF hiển thị “—” cho lớp rỗng và 0% khi lớp có sĩ số mà không ai đạt. Giữ literal cũ trong `TiLeDiSan` nếu phải chuẩn hóa | Duyệt hiển thị hồ sơ lịch sử và giữ giá trị gốc. Báo cáo các giá trị lệch trước khi bật CHECK |
| 15. Transaction và đồng thời | Demo đọc snapshot, so baseline khi ghi điểm. Pool hiện chưa có BUS/DAL giao dịch | InnoDB, FK/UNIQUE/CHECK cho invariant từng bản ghi, khóa theo phạm vi và version cho ghi đồng thời, idempotency cho thao tác tạo qua mạng. Phương án lạc quan thuần túy vẫn cần khóa hoặc cơ chế tương đương để bảo vệ sĩ số và Admin cuối | UI nhận 409 và giữ draft. Không báo thành công trước commit. ERD bổ sung version/khóa ghép; quy tắc xuyên hàng thực thi trong service | Duyệt hành vi 409, retry và request lặp. Kiểm thử race và rollback trên DB biệt lập trước migration thật |

**Minh họa phép tính** · Với điểm đầu vào hai chữ số lẻ, đặt `s = shortCents + 2 × periodCents`. So đạt môn bằng `s ≥ 3 × thresholdCents`. Với `n` môn đủ điểm, so ngưỡng TB kỳ bằng `Σs ≥ 3 × n × semesterThresholdCents`, đồng thời yêu cầu từng môn đạt ngưỡng môn. Cách biểu diễn này giữ nguyên công thức, tránh chia làm mất độ chính xác khi phân loại.

## 3. ERD đề xuất

**19 bảng** nếu duyệt phương án chính. Giữ nguyên `KHOI`, điều chỉnh 11 bảng hiện có, thêm 7 bảng cho năm, lịch sử roster, môn theo kỳ, hồ sơ giáo viên, tài khoản và hai loại phân công. Khóa ghép và CHECK chi tiết nằm sau sơ đồ. Phiên xác thực là quyết định của Phase 13, chưa định danh bảng trong ERD này.

```mermaid
erDiagram
    KHOI ||--o{ LOP : phan_khoi
    NAMHOC ||--o{ LOP : mo_lop
    NAMHOC ||--o{ HOCKY : co_ky
    HOCKY ||--o{ MONHOCKY : cong_bo
    MONHOC ||--o{ MONHOCKY : ap_dung
    LOP ||--o{ XEPLOP : roster
    HOCKY ||--o{ XEPLOP : theo_ky
    HOCSINH ||--o{ XEPLOP : lich_su
    LOP ||--o| PHANCONGCHUNHIEM : phu_trach
    GIAOVIEN o|--o{ PHANCONGCHUNHIEM : chu_nhiem
    LOP ||--o{ PHANCONGGIANGDAY : co_slot
    MONHOCKY ||--o{ PHANCONGGIANGDAY : theo_mon_ky
    GIAOVIEN o|--o{ PHANCONGGIANGDAY : giang_day
    HOCSINH o|--o| TAIKHOAN : ho_so_hoc_sinh
    GIAOVIEN o|--o| TAIKHOAN : ho_so_giao_vien
    LOP ||--o{ BANGDIEM : co_so
    MONHOCKY ||--o{ BANGDIEM : theo_mon_ky
    BANGDIEM ||--o{ CTBANGDIEMMON : chi_tiet
    XEPLOP ||--o{ CTBANGDIEMMON : dung_roster
    MONHOCKY ||--o{ BAOCAOTKMON : tong_ket_mon
    HOCKY ||--o{ BAOCAOTKHOCKY : tong_ket_ky
    BAOCAOTKMON ||--o{ CTBAOCAOTKMON : dong_lop
    BAOCAOTKHOCKY ||--o{ CTBAOCAOTKHOCKY : dong_lop
    LOP ||--o{ CTBAOCAOTKMON : lop_tai_ky
    LOP ||--o{ CTBAOCAOTKHOCKY : lop_tai_ky
    TAIKHOAN o|--o{ BAOCAOTKMON : nguoi_lap
    TAIKHOAN o|--o{ BAOCAOTKHOCKY : nguoi_lap
    KHOI {
        int MaKhoi PK
        string TenKhoi UK
    }
    NAMHOC {
        int MaNamHoc PK
        int NamBatDau UK
        int NamKetThuc
        string TrangThai
    }
    LOP {
        int MaLop PK
        int MaKhoi FK
        int MaNamHoc FK
        string TenLop
        string TrangThai
        int PhienBan
    }
    HOCKY {
        int MaHocKy PK
        int MaNamHoc FK
        int SoKy
        string TenHocKy
        string TrangThai
        decimal NguongMonKhiChot
        decimal NguongKyKhiChot
        int PhienBanThamSoKhiChot
    }
    MONHOC {
        int MaMonHoc PK
        string TenMonHoc UK
        string TrangThai
        int PhienBan
    }
    MONHOCKY {
        int MaHocKy PK, FK
        int MaMonHoc PK, FK
        boolean TinhVaoTongKet
    }
    HOCSINH {
        int MaHocSinh PK
        string HoTen
        string GioiTinh
        date NgaySinh
        string DiaChi
        string Email
        int PhienBan
    }
    XEPLOP {
        int MaHocSinh PK, FK
        int MaHocKy PK, FK
        int MaLop FK
        int MaNamHoc FK
        datetime XepLuc
    }
    GIAOVIEN {
        int MaGiaoVien PK
        string HoTen
        string Email
        string EmailChuan UK
        int PhienBan
    }
    PHANCONGCHUNHIEM {
        int MaLop PK, FK
        int MaNamHoc FK
        int MaGiaoVien FK
        int PhienBan
    }
    PHANCONGGIANGDAY {
        int MaLop PK, FK
        int MaMonHoc PK, FK
        int MaHocKy PK, FK
        int MaNamHoc FK
        int MaGiaoVien FK
        int PhienBan
    }
    TAIKHOAN {
        int MaTaiKhoan PK
        string TenDangNhap
        string TenDangNhapChuan UK
        string VaiTro
        boolean BiKhoa
        string HoTenAdmin
        string Email
        string EmailChuan UK
        int MaHocSinh UK, FK
        int MaGiaoVien UK, FK
        string PasswordHash
        int PhienBan
    }
    THAMSO {
        int Id PK
        int TuoiToiThieu
        int TuoiToiDa
        int SiSoToiDa
        decimal DiemDatMon
        decimal DiemDatHocKy
        int PhienBan
    }
    BANGDIEM {
        int MaBangDiem PK
        int MaLop FK
        int MaMonHoc FK
        int MaHocKy FK
        int MaNamHoc FK
        int PhienBan
    }
    CTBANGDIEMMON {
        int MaCTBangDiem PK
        int MaBangDiem FK
        int MaHocSinh FK
        int MaLop FK
        int MaHocKy FK
        decimal Diem15Phut
        decimal Diem1Tiet
        decimal DiemTB "Projection de xuat"
    }
    BAOCAOTKMON {
        int MaBaoCaoTKMon PK
        int MaMonHoc FK
        int MaHocKy FK
        int MaNamHoc FK
        int MaKhoiLoc FK
        int NguoiLap FK
        datetime ThoiDiemLap
        datetime ThoiDiemLuu
        string NhanNamHoc
        string NhanHocKy
        string NhanKhoiLoc
        string TenMonSnapshot
        decimal DiemDatMon
        decimal DiemDatHocKy
        int PhienBanSnapshot
        string KhoaYeuCau
    }
    BAOCAOTKHOCKY {
        int MaBaoCaoTKHocKy PK
        int MaHocKy FK
        int MaNamHoc FK
        int MaKhoiLoc FK
        int NguoiLap FK
        datetime ThoiDiemLap
        datetime ThoiDiemLuu
        string NhanNamHoc
        string NhanHocKy
        string NhanKhoiLoc
        decimal DiemDatMon
        decimal DiemDatHocKy
        json DanhMucMonSnapshot
        int PhienBanSnapshot
        string KhoaYeuCau
    }
    CTBAOCAOTKMON {
        int MaCTBaoCaoTKMon PK
        int MaBaoCaoTKMon FK
        int MaLop FK
        int MaNamHoc FK
        string TenLopSnapshot
        string NhanKhoiSnapshot
        int SiSo
        int SoLuongDat
        int SoLuongThieu
        decimal TiLe
        decimal TiLeDiSan
    }
    CTBAOCAOTKHOCKY {
        int MaCTBaoCaoTKHocKy PK
        int MaBaoCaoTKHocKy FK
        int MaLop FK
        int MaNamHoc FK
        string TenLopSnapshot
        string NhanKhoiSnapshot
        int SiSo
        int SoLuongDat
        int SoLuongThieu
        decimal TiLe
        decimal TiLeDiSan
    }
```

### Khóa và kiểm tra bổ sung cho schema đích

| Phạm vi | Đề xuất DDL và invariant ngoài DDL |
| --- | --- |
| `NAMHOC`, `HOCKY`, `LOP` | `NamKetThuc = NamBatDau+1`, số kỳ chỉ 1 hoặc 2. UNIQUE `(MaNamHoc,SoKy)` và `(MaNamHoc,TenLop)`. Thêm khóa ứng viên `(MaHocKy,MaNamHoc)` và `(MaLop,MaNamHoc)` cho FK ghép. CHECK miền trạng thái sau mapping. Quản lý một năm mặc định ở service hoặc cấu hình triển khai đã duyệt. Kỳ đóng phải có cả hai ngưỡng và phiên bản tham số. |
| `MONHOCKY` | PK `(MaHocKy,MaMonHoc)`. `TinhVaoTongKet` biểu diễn tập môn áp dụng của kỳ, đồng thời giữ được dòng tham chiếu lịch sử nếu một môn ngừng áp dụng. Gán mới chỉ dùng môn áp dụng của kỳ mở. Không dùng `MONHOC.TrangThai` hiện tại để lọc lại kỳ đã đóng. Nếu một môn từng có điểm nhưng bị đổi phạm vi giữa kỳ, không sửa hồi tố nếu chưa duyệt. |
| `XEPLOP` | PK học sinh–kỳ, UNIQUE `(MaHocSinh,MaLop,MaHocKy)` làm đích FK điểm. Hai FK ghép khóa lớp và kỳ cùng năm. `XepLuc` nullable với dòng chuyển đổi không rõ thời điểm. Index `(MaLop,MaHocKy,MaHocSinh)` cho roster và kiểm tra sĩ số. |
| Phân công | Chủ nhiệm UNIQUE `(MaNamHoc,MaGiaoVien)`, GV nullable khi bỏ gán để giữ trạng thái phiên bản. Giảng dạy PK lớp–môn–kỳ, FK đến `MONHOCKY`, FK ghép lớp/kỳ cùng năm và index theo `MaGiaoVien,MaHocKy`. Kiểm tra kỳ mở ở service. |
| Điểm | `BANGDIEM` UNIQUE lớp–môn–kỳ và khóa ứng viên `(MaBangDiem,MaLop,MaHocKy)`. Chi tiết giữ UNIQUE bảng–học sinh và hai FK ghép vào đầu bảng và roster. Giữ CHECK 0–10, giữ NULL độc lập. TB là projection chỉ khi cả hai điểm có giá trị, tính theo công thức hiện hành. Nếu đổi sang generated column, triển khai sau đối soát và kiểm thử DB đích. |
| Tài khoản và giáo viên | Username/email chuẩn hóa có UNIQUE thật với collation nhất quán đã kiểm thử. Role chỉ `ADMIN,TEACHER,STUDENT`. CHECK yêu cầu đúng một FK hồ sơ với T/S, cả hai NULL với ADMIN và tên Admin hợp lệ. FK nullable UNIQUE cho phép nhiều tài khoản không gắn loại hồ sơ đó. Hash chỉ có khi đã cấp thông tin xác thực. Invariant Admin hoạt động cuối kiểm tra trong transaction. Không dùng DB role của MySQL thay role nghiệp vụ. |
| `THAMSO` | PK và CHECK `Id=1` đảm bảo tối đa một dòng. Seed một dòng đã duyệt, cấm ứng dụng xóa để đạt đúng một dòng. CHECK tuổi, sĩ số và hai ngưỡng như baseline. Không tự gộp cấu hình cũ khi có nhiều dòng. |
| Snapshot | FK `(MaHocKy,MaNamHoc)` ở đầu, FK `(MaLop,MaNamHoc)` và `(MaBaoCao…,MaNamHoc)` ở chi tiết, FK môn–kỳ cho tổng kết môn. UNIQUE hiện có báo cáo–lớp. Với bản mới, `SiSo≥0`, `SoLuongDat≥0`, `SoLuongThieu≥0`, tổng hai số không vượt sĩ số. Số không đạt suy ra từ ba cột. `TiLe IS NULL` khi lớp rỗng, lớp có sĩ số yêu cầu `TiLe IS NOT NULL`, trong [0,100] và khớp giá trị đã làm tròn. Giá trị legacy ngoài quy tắc mới lưu ở `TiLeDiSan` và truy xuất được. Legacy có thể thiếu số lượng chưa nhập và metadata, phiên bản snapshot phân biệt rõ nguồn. Header mới ghi actor, thời điểm UTC và request key. UNIQUE actor–key theo từng loại snapshot, kiểm tra payload/preview khớp trước khi trả bản đã lưu. |

Các FK lịch sử dùng RESTRICT để bảo toàn bản ghi đang được tham chiếu. Kỳ mở chỉ được cấp môn/roster theo workflow đã duyệt. Trên DB live, xác minh bản MySQL thực thi CHECK trước khi dùng các ràng buộc này để nghiệm thu. [MySQL CHECK constraints](https://dev.mysql.com/doc/refman/8.0/en/create-table-check-constraints.html)

## 4. Transaction và concurrency

| Thao tác | Đơn vị nguyên tử và khóa | Điều kiện cạnh tranh cần test |
| --- | --- | --- |
| Tiếp nhận và xếp lớp | Đọc chính sách nhất quán. Xếp lớp khóa kỳ, lớp đích và hồ sơ học sinh theo thứ tự ổn định. Recheck kỳ mở, số thành viên, trùng và đã xếp trước khi insert. Rollback cả lô nếu một dòng lỗi | Hai transaction tranh vị trí cuối, được tối đa một thành công. Một học sinh không thể vào hai lớp cùng kỳ |
| Chủ nhiệm và giảng dạy | Khóa phạm vi lớp/kỳ, kiểm tra version, hợp lệ GV và môn. UNIQUE giải quyết việc hai lớp tranh cùng GV chủ nhiệm. Quyền ghi điểm đọc lại sau khóa chung lớp/kỳ, cả khi slot hiện chưa có dòng | Đổi phân công khi màn hình điểm đang mở; GV cũ không thể ghi sau khi đổi. Trùng khóa trả 409 |
| Lưu điểm | Trên cùng connection đã mở transaction, khóa kỳ/lớp, slot, đầu bảng và chi tiết theo mã. Kiểm tra role, roster, version/baseline, miền điểm. Tạo đầu bảng bằng khóa duy nhất, ghi điểm và tăng version cùng commit | Hai người tạo cùng một đầu bảng, sửa cùng ô, xếp lớp đồng thời, rollback khi nửa lô không hợp lệ |
| Chốt kỳ và sửa quy định | Khóa dòng policy và kỳ theo thứ tự thống nhất. Khi chốt, ghi ngưỡng, version và trạng thái trong cùng commit. Writer điểm/phân công kiểm tra trạng thái kỳ bằng khóa tương thích | Đóng kỳ khi có lô điểm đang ghi; dữ liệu kỳ đã chốt không phụ thuộc lần sửa policy về sau |
| Preview và lưu snapshot | Preview đọc consistent snapshot InnoDB. Khi lưu, xác minh actor, quyền, preview còn hiệu lực và version theo policy đã duyệt. Ghi đầu và toàn bộ chi tiết trong một giao dịch; retry dùng idempotency key và fingerprint | Hai lần gửi cùng key sinh đúng một bản; key trùng khác payload trả 409. Đổi tên/ngưỡng sau commit không làm đổi bản cũ |
| Tài khoản và email | Ghi hồ sơ và email projection cùng transaction. Serialize thao tác phá vỡ invariant Admin cuối bằng một điểm khóa ổn định, đề xuất dùng dòng `THAMSO.Id=1` làm khóa đồng bộ trong Phase 12.2 khi chưa có entity cấu hình khác. Khi pha auth hoàn tất, đổi quyền/khóa thu hồi phiên theo thiết kế Phase 13 | Hai Admin đồng thời khóa/hạ quyền nhau vẫn còn ít nhất một Admin hoạt động sau khi bootstrap. Gắn một hồ sơ hoặc email trùng chỉ một yêu cầu thành công |

Quy ước khóa chung cho thao tác liên miền là policy trước, rồi kỳ, lớp, slot/đầu bảng, cuối cùng các bản ghi chi tiết sắp theo PK. Khi khóa nhiều lớp, khóa theo ID tăng dần. Dùng SQL tham số hóa, rollback và release connection khi lỗi. Retry có giới hạn chỉ cho thao tác an toàn hoặc có idempotency key. `409` trả về cho xung đột dữ liệu có thể xử lý và UI giữ draft. Locking reads yêu cầu transaction đang hoạt động. [MySQL locking reads](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html)

## 5. Migration plan để duyệt

1. **Kiểm kê read-only sau khi mở kết nối.** Lấy version, engine, charset/collation, SQL mode, bảng/index/constraints, số hàng, ORPHAN, bản ghi trùng và dấu vết năm/kỳ/roster. Kiểm kê trạng thái và độ dài thực tế. Kiểm tra số dòng `THAMSO`, điểm cũ lệch công thức, tỷ lệ legacy của lớp rỗng và báo cáo thiếu metadata.
2. **Chốt dữ liệu và lập bản sao phục hồi.** Duyệt mã năm/kỳ, danh mục môn và mapping, thông tin ghi lịch sử, quy tắc điểm và xác thực tác giả/nguồn. Backup nhất quán và thử restore trên schema biệt lập. Tách reference seed được duyệt, fixtures nghiệp vụ và dữ liệu đang dùng. Không nhập localStorage tự động.
3. **Mở rộng trước.** Tạo migration được đánh số cho các bảng mới, thêm cột nullable hoặc cầu tương thích. Giữ tên bảng hiện hữu, mã PK và liên kết cũ. Đối soát collation/tên môn chuẩn hóa, xung đột email và độ dài trước khi đổi unique hoặc miền trạng thái. Chạy mỗi migration thử trên schema trống và bản sao dữ liệu thực.
4. **Backfill có bằng chứng.** Duy trì bảng đối chiếu phiên bản hoặc tệp ánh xạ migration đã duyệt. Khởi tạo năm/kỳ, lớp, tập môn và roster từ nguồn đã xác nhận. Tách dòng chưa rõ năm hoặc thiếu roster để duyệt, không suy từ lớp hiện tại. Giữ điểm nguồn, bản TB cũ và giá trị báo cáo cũ; chỉ chuẩn hóa trường mục tiêu sau đối soát. Không điền nhãn snapshot thiếu bằng dữ liệu hiện hành như thể đó là dữ liệu gốc.
5. **Siết ràng buộc và nghiệm thu trên bản sao.** So số hàng/PK/FK, giá trị điểm/NULL, snapshot và số liệu báo cáo cũ. Chạy validation lớp trống, điểm sát ngưỡng, khóa chéo năm, quyền hạn, race và rollback. Bật FK, CHECK, UNIQUE sau khi không còn lỗi chặn. MySQL atomic DDL theo từng lệnh không cho rollback cả chuỗi migration như một giao dịch DML, nên cần checkpoint, kế hoạch restore và điều kiện dừng mỗi bước. [MySQL atomic DDL](https://dev.mysql.com/doc/refman/8.0/en/atomic-ddl.html)
6. **Chuyển nguồn ở phase triển khai đã duyệt.** DAL đọc schema đích; Phase 12.5 chuyển DTO theo năm/kỳ và bỏ ghi cột tương thích. Giữ `HOCSINH.MaLop` và dữ liệu gốc cho tới khi đã kiểm tra consumer, thử restore và duyệt riêng việc dừng tương thích. Phase 13 mới mở xác thực và phân quyền thật.

## 6. Chẩn đoán môi trường MySQL

| Kiểm tra chỉ đọc | Kết quả |
| --- | --- |
| Kết nối TCP | `localhost:3306`, `127.0.0.1:3306` và `::1:3306` đều `ECONNREFUSED`. `netstat` không thấy listener 3306/33060. Chưa tới bước xác thực |
| Windows | Không thấy service MySQL/MariaDB, process `mysqld`/`mariadbd`, client/server trên PATH hoặc thư mục cài mặc định đã kiểm tra. Kết quả không bao quát binary tùy chỉnh hoặc WSL |
| Docker | Có Docker CLI, context hiện tại `desktop-linux`. Cả pipe của context này và context `default` đều không truy cập được. Chưa xác minh container, port mapping hay volume |
| WSL | Liệt kê được `Ubuntu-24.04` và `docker-desktop`, ban đầu đều dừng. Đã mở Ubuntu để kiểm tra: không thấy binary hoặc gói server tương ứng trên các đường kiểm tra, service MySQL/MariaDB không hoạt động và không có listener 3306/33060. Probe IPv4 từ Windows sau kiểm tra vẫn `ECONNREFUSED` |
| Pool ứng dụng | `server/config/db.js` nạp bằng `node --env-file=server/.env` và chạy `SELECT VERSION()`. Pool cũng trả `ECONNREFUSED`. Không xuất thông tin xác thực. Chưa xác minh version, bảng, ràng buộc, index hoặc dữ liệu live |

Nếu dự án dùng instance Docker có sẵn, mở Docker Desktop, chờ daemon sẵn sàng rồi kiểm tra mapping. Không tạo container mới hay thay volume trước khi xác định nguồn dữ liệu.

```powershell
docker context show
docker ps -a --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
# Chỉ chạy khi đã xác định đúng container MySQL hiện hữu đang dừng
docker start <ten-container-hien-huu>
Test-NetConnection 127.0.0.1 -Port 3306
```

Nếu DB ở máy khác hoặc cổng khác, lấy host, port, schema và tài khoản đọc từ người quản trị, cập nhật cấu hình local rồi probe lại. Nếu nhóm dùng Windows Service, xác định service thực tế bằng `Get-Service *mysql*,*maria*` và chỉ bật đúng instance được xác nhận. Sau khi TCP thành công, nếu MySQL client có sẵn thì chạy truy vấn sau và nhập mật khẩu tại prompt.

```powershell
mysql --protocol=TCP -h 127.0.0.1 -P 3306 -u <tai-khoan-doc> -p <schema> -e "SELECT VERSION(), DATABASE(); SHOW TABLES;"
```

Sau khi kết nối, đọc `information_schema.TABLES`, `COLUMNS`, `TABLE_CONSTRAINTS`, `KEY_COLUMN_USAGE`, `CHECK_CONSTRAINTS` và `STATISTICS`. Chỉ lấy metadata và số lượng cần đối soát. Lỗi 1045 lúc đó mới thuộc quyền/thông tin đăng nhập, lỗi 1049 thuộc tên schema.

## 7. Điều kiện duyệt và bàn giao

| Cần xác nhận | Điều kiện để tiến hành |
| --- | --- |
| Danh mục chính thức | Nhận tài liệu chín môn, map với 5/10 môn đang có, chốt môn áp dụng theo kỳ hay còn phân biệt khối |
| Thời gian và lịch sử | Chốt năm/kỳ gốc cho dữ liệu thật, xếp lớp theo kỳ và có cần chuyển giữa kỳ, chủ nhiệm có thay giữa năm, quyền đọc của GV khi đã đổi slot |
| Điểm và quy định | Chấp thuận scale nhập, hiển thị half-up, so ngưỡng trước làm tròn, cách xử lý TB lưu lệch và dòng `THAMSO` authoritative |
| Snapshot và tài khoản | Duyệt `TiLe=NULL` cho lớp rỗng và phục dựng legacy, quy tắc preview hết hạn, chuẩn email/link và cách bootstrap Admin nội bộ |
| Hạ tầng | Xác nhận đúng instance/snapshot, kết nối bằng tài khoản đọc, đối chiếu schema live, backup thử restore và chạy migration trên bản sao |

**Sẵn sàng chuẩn bị Phase 12.2 trên schema kiểm thử biệt lập. Migration dữ liệu hiện hữu chưa sẵn sàng** vì còn kết nối, bằng chứng lịch sử và các quyết định nghiệp vụ cần duyệt. Tài liệu này bàn giao proposal và điều kiện để nhóm chốt thiết kế.
