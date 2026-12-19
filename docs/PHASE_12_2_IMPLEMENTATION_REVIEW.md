# Phase 12.2 — Review triển khai và độ phức tạp

**Kết luận** · DAL và schema MySQL biệt lập đủ làm nền để bắt đầu BUS có kiểm soát. Việc ghi dữ liệu thật còn phụ thuộc quy tắc nghiệp vụ, scope phía server và mapping legacy. Review này bổ sung [nền tảng Phase 12.2](DATABASE_FOUNDATION.md), [ma trận quyết định](DATABASE_DESIGN_DECISIONS.md) và [ERD/từ điển vật lý](DATABASE_DATA_DICTIONARY.md).

## 1. Kiểm kê Git

Đo trên `feature/ui-foundation` so với HEAD `5970465` trước khi tạo báo cáo này. Index trống. Git numstat đo các file tracked, số dòng vật lý đo các file untracked. Không có commit riêng làm mốc ngay trước triển khai. Vì vậy đường dẫn backend/Compose có thể quy thuộc theo nguồn, còn hai tài liệu audit có dòng từ cả bước chuẩn bị và triển khai. Tách riêng bản proposal 340 dòng và frontend checkpoint đi trước. Không đưa node_modules, dist, cache, dump hoặc file env cục bộ vào phép tính.

| Module | File mới | File sửa | Thêm | Xóa |
| --- | ---: | ---: | ---: | ---: |
| Runtime Express và cấu hình pool | 0 | 2 | 39 | 13 |
| Hạ tầng Compose, bootstrap/grants, env mẫu, package và pool local | 5 | 2 | 113 | 5 |
| DDL versioned 001–004 | 4 | 0 | 288 | 0 |
| Repository, transaction và audit | 5 | 0 | 403 | 0 |
| Runner migration/setup | 2 | 0 | 112 | 0 |
| Reference seed SQL | 1 | 0 | 3 | 0 |
| Automated tests | 2 | 0 | 267 | 0 |
| Fixture kiểm thử | 1 | 0 | 42 | 0 |
| Benchmark | 1 | 0 | 118 | 0 |
| Backup, restore và persistence probe | 3 | 0 | 133 | 0 |
| Công cụ sinh từ điển | 1 | 0 | 110 | 0 |
| **Tổng code/SQL/config thuộc backend, chưa tính tài liệu** | **25** | **4** | **1.628** | **18** |
| Tài liệu foundation và hai tài liệu cập nhật liên kết | 1 | 2 | 143 | 0 |
| Từ điển/ERD sinh từ metadata | 1 | 0 | 601 | 0 |
| **Tổng phạm vi backend và tài liệu trên** | **27** | **6** | **2.372** | **18** |

Không ghi nhận file bị xóa. Phần runtime và repository tăng ròng **429 dòng** (442 thêm, 13 xóa). Cả code, SQL, tooling và config backend tăng ròng **1.610 dòng**. `server/database.sql` và `server/seed.sql` cũ không có diff. Proposal `DATABASE_DESIGN_DECISIONS.md` (340 dòng) và nhóm frontend/checkpoint (4 mới, 29 sửa, +429/−96) nằm ngoài tổng. Bản từ điển 601 dòng là tài liệu sinh tự động, không tính là source nghiệp vụ. File env thật được ignore, dump nằm ngoài repository.

## 2. So sánh nghiệp vụ trước và sau

Frontend vẫn dùng cùng model demo và biểu mẫu, vì không có API nghiệp vụ mới. Căn cứ hệ thống gồm [phạm vi nghiệp vụ](design/FUNCTIONAL_SCOPE.md), [đặc tả màn hình](design/SCREEN_SPECIFICATION.md), [ma trận quyền](design/ROLE_PERMISSION_MATRIX.md) và [API inventory](API_CONTRACT_INVENTORY.md). “Đã kiểm thử” trong bảng dưới là bằng chứng DB/DAL của lần chạy Phase 12.2 trước, trừ phần frontend và metadata được xác minh lại ở mục 6.

| Nghiệp vụ | Trước Phase 12.2 | Đã triển khai và lý do | UI, lịch sử, kiểm thử và vấn đề mở |
| --- | --- | --- | --- |
| Tiếp nhận học sinh, YC1 | `academicData.validateStudent` dùng tuổi theo năm, hồ sơ trùng và quy định demo | `academicRepository.insertStudent/updateStudent` tạo ID ổn định, cập nhật có version và email liên kết cùng transaction | UI còn demo. Bảo toàn ID. Test projection và rollback khi email trùng đã có. Kiểm tra tuổi/trùng của BUS và danh mục giới tính còn mở |
| Xếp lớp, YC2 | `assignRoster` dựa lớp hiện tại, từ chối vượt sĩ số và đã xếp | `lockClassTerm/lockStudent/addEnrollment`, PK học sinh–kỳ và FK lớp/kỳ cùng năm, phục vụ toàn vẹn roster | UI chưa đổi. Có test hai yêu cầu tranh chỗ cuối với callback kiểm tra sĩ số. DAL ghi đơn lẻ không tự chặn quá sĩ số; hợp đồng BUS phải giữ khóa và kiểm tra |
| Chuyển lớp | Demo chặn học sinh đã xếp | `XEPLOP` cho phép lớp khác ở kỳ/năm mới, FK điểm giữ roster cũ | Đã test cùng ID qua kỳ/năm mới và lớp sai context bị từ chối. Chuyển giữa kỳ, chuyển điểm, hồ sơ rời trường/tốt nghiệp chờ chính sách |
| Tra cứu, YC3 | Demo ráp hồ sơ, lớp, điểm và tìm theo tên/mã/lớp | `findStudent/searchStudents/roster/enrollmentHistory` truy vấn có tham số; tìm tiền tố dùng index | UI vẫn tìm theo cách hiện tại. Tiền tố của DAL chưa tương đương tìm chuỗi con/mã/lớp. Đã đo truy vấn và test lịch sử/DATE. Chốt filter và scope lúc nối BUS |
| Giáo viên | Demo có ID, tên, email | `GIAOVIEN`, `findTeacher/insertTeacher/updateTeacher`, unique email chuẩn hóa, cờ hoạt động và projection email trong transaction | GUI vẫn demo. Giáo viên ngừng hoạt động giữ FK. Test dùng hồ sơ fixture; chưa có luồng UI hoặc test DAL trực tiếp cho mọi thao tác hồ sơ GV. Nguồn hồ sơ và chính sách ngừng hoạt động chờ duyệt |
| Chủ nhiệm | `assignTeacher` giữ một GV/lớp và một lớp/GV trong demo | `insertHomeroom/lockHomeroom/replaceHomeroom`, unique GV theo năm, version và ghi audit khi thay | Có test chống trùng chủ nhiệm. Quyền chủ nhiệm chỉ xem theo tài liệu. Chưa duyệt cách cho GV cũ đọc kỳ trước khi đổi giữa năm |
| Giảng dạy | Slot lớp–môn–kỳ có thể thay/bỏ GV | `insertTeaching/lockTeaching/replaceTeaching`, khóa slot và FK môn/kỳ, audit trước/sau | Đã test tranh phiên bản thay người và nội dung audit. Điểm cũ không phụ thuộc FK GV. Kiểm quyền ghi theo phân công còn hiệu lực trong BUS và lịch sử hiệu lực chi tiết vẫn cần chốt |
| Môn học | `saveSubject` đổi trạng thái toàn danh mục, demo 5 môn và seed cũ 10 | `MONHOC/MONHOCKY` tách hồ sơ môn và tập môn từng kỳ; `termSubjects` đọc theo kỳ | Test tắt môn vẫn đọc được điểm lịch sử đã có. GUI và danh mục chưa đổi. Chưa có thao tác CRUD môn ở repository mới; danh mục 9 môn và biến thiên theo khối chờ duyệt |
| Nhập điểm, YC4 | `saveGradeboard/checkGradeDraft` giữ NULL/0 và so bản nháp | `scoreDecimal/advanceGradebook/writeGrade` lưu chuỗi decimal ≤2 số lẻ có version và FK ghép | Test 0, NULL, sai miền/scale, sai roster, duplicate và cạnh tranh version. Demo nhận nhiều hơn hai số lẻ, đây là khác biệt ở ranh giới DAL chưa nối UI. BUS phải phân quyền, kiểm kỳ mở và áp chung version cho lô |
| Tính TB | `subjectAverage/semesterResult` giữ trọng số 1:2, chỉ tính khi đủ dữ liệu; DDL cũ có `DiemTB` | Schema mới lưu điểm thành phần. DAL đọc chuỗi và giữ context; không có phép tính TB mới trong runtime | Công thức demo giữ nguyên. Test đầu vào sát ngưỡng biểu diễn chính xác, chưa phải test phân loại BUS. Chốt làm tròn, ngưỡng sát biên và TB legacy |
| Báo cáo môn, YC5.1 | `reportDraft` tạo aggregate và snapshot demo | `reportRepository.insertSnapshot/readSnapshot/listSnapshots` lưu đầu và dòng lớp, nhãn/threshold/version, idempotency và audit | Test rollback, duplicate, bất biến, scope hàng và tỷ lệ lớp rỗng. Chưa thay UI/PDF. Quyền theo môn, preview canonical và xử lý bản cũ thuộc BUS/migration |
| Báo cáo kỳ, YC5.2 | `semesterResult` xét đủ môn rồi tổng hợp snapshot | Cặp bảng kỳ lưu thêm danh mục đã chụp, repository dùng chung và bỏ danh mục cấp trường khi đọc có scope | Đã test đọc snapshot, lọc metadata và restore. UI giữ nguyên. Chốt hiệu lực môn theo kỳ và sửa/supersede báo cáo |
| Quy định, YC6 | Snapshot demo với tuổi, sĩ số, hai ngưỡng; `THAMSO` SQL cũ có thể nhiều dòng | PK/CHECK singleton và `currentPolicy/updatePolicy` có version; metadata ngưỡng lúc chốt kỳ | Test sửa policy không sửa snapshot cũ, có một dòng trên DB mới. Chưa có BUS chốt kỳ; chọn dòng authoritative của DB cũ còn mở |
| Tài khoản | Demo `accountData`, link đúng role, unique và giữ Admin cuối | `TAIKHOAN` CHECK role/link, unique username/email, `findAccount/setAccountLocked/lockAdminInvariant`. DB app không được đọc hash | Test link sai, quyền cột và projection. Chưa có auth/phiên hoặc test orchestration chặn khóa Admin cuối. Chốt bootstrap, chính sách email, khóa và thu hồi phiên |
| Phạm vi dữ liệu | Selector Teacher/Student và dev route guard | `teachingSlots/assignedStudents` lọc phân công, `results` theo student ID, report có bộ lọc class/subject do caller cấp | Một số truy vấn scope đã đo/test, nhưng DAL không xác định actor đã xác thực. BUS/API phải resolve Student self-access, quyền Teacher trên cả class–term–subject và mọi endpoint/print/export. Quyền quá khứ khi đổi phân công cần duyệt |

## 3. Giải trình 21 bảng

**12 bảng cũ → 19 bảng proposal → 21 bảng vật lý.** Giữ đủ 12 tên bảng cũ trong schema mới dù kiểu/khóa của nhiều bảng đã thay đổi. Bảy bảng nghiệp vụ bổ sung là `NAMHOC`, `XEPLOP`, `MONHOCKY`, `GIAOVIEN`, `TAIKHOAN`, `PHANCONGCHUNHIEM`, `PHANCONGGIANGDAY`. Hai bảng vượt số proposal là audit và journal. Không có bảng cũ nào bị xóa khỏi DDL legacy. Schema mới thay ID kỹ thuật của ba bảng chi tiết bằng khóa ghép và chuyển nguồn lớp của học sinh sang roster. Thông tin khóa ghép và CHECK đầy đủ ở [từ điển dữ liệu](DATABASE_DATA_DICTIONARY.md).

| Bảng | PK → FK | Nghiệp vụ và lý do độc lập | Bảo toàn lịch sử, mức cần thiết |
| --- | --- | --- | --- |
| `KHOI` | `MaKhoi` → — | Danh mục nhiều lớp và bộ lọc tham chiếu, dùng chung tên khối | Giữ ID khối. **ESSENTIAL** trong mô hình danh mục hiện tại |
| `NAMHOC` | `MaNamHoc` → — | Định danh niên khóa dùng chung cho lớp/kỳ, tránh lặp ngày và năm | Giữ lịch từng năm. **ESSENTIAL** cho nhiều năm |
| `HOCKY` | `MaHocKy` → `NAMHOC` | Ngữ cảnh I/II trong năm, thời gian và chốt kỳ độc lập với lớp | Giữ kỳ đã đóng và ngưỡng chốt. **ESSENTIAL** |
| `LOP` | `MaLop` → `KHOI,NAMHOC` | Định danh nhóm vận hành, cùng tên có thể mở các năm khác | Không ghi đè lớp cũ. **ESSENTIAL** |
| `HOCSINH` | `MaHocSinh` → — | Hồ sơ YC1, ID cá nhân ổn định; khác với tư cách thành viên kỳ | Không nhân bản hồ sơ theo năm. **ESSENTIAL** |
| `XEPLOP` | `(MaHocSinh,MaHocKy)` → `HOCSINH,LOP,HOCKY` | Quan hệ thành viên chuẩn cho sĩ số, điểm và lịch sử lớp | Giữ lớp theo kỳ và FK điểm. **ESSENTIAL** |
| `MONHOC` | `MaMonHoc` → — | Danh mục môn ổn định qua các kỳ | Ngừng môn không mất FK. **ESSENTIAL** |
| `MONHOCKY` | `(MaHocKy,MaMonHoc)` → `HOCKY,MONHOC` | Tập môn áp dụng của kỳ, không suy từ danh mục hoặc GV hiện tại | Kỳ cũ giữ tập môn kể cả khi môn tắt. **ESSENTIAL** để tái lập kết quả học kỳ |
| `GIAOVIEN` | `MaGiaoVien` → — | Hồ sơ dùng cho nhiều slot và có thể chưa có tài khoản | Giữ tham chiếu khi ngừng hoạt động. **ESSENTIAL** |
| `PHANCONGCHUNHIEM` | `MaLop` → `LOP,GIAOVIEN` | Khóa duy nhất mỗi GV theo năm và quyền chủ nhiệm cấp lớp | Giữ phân công qua các năm và audit thay người. **ESSENTIAL** cho chủ nhiệm; thời gian hiệu lực còn mở |
| `PHANCONGGIANGDAY` | `(MaLop,MaHocKy,MaMonHoc)` → `LOP,HOCKY,MONHOCKY,GIAOVIEN` | Grain lớp–môn–kỳ và quyền ghi điểm, khác chủ nhiệm | Giữ slot cũ và audit. **ESSENTIAL** |
| `TAIKHOAN` | `MaTaiKhoan` → `HOCSINH,GIAOVIEN` tùy role | Username/quyền/trạng thái độc lập với hồ sơ; Admin có thể không gắn hồ sơ | Giữ actor khi khóa và FK báo cáo/audit. **ESSENTIAL** cho đa vai trò |
| `THAMSO` | `Id=1` → — | Một nguồn policy hiện hành cho YC6, khác ngưỡng snapshot | Version và bản chốt kỳ giữ ngữ cảnh. **ESSENTIAL** |
| `BANGDIEM` | `MaBangDiem` → `LOP,HOCKY,MONHOCKY` | Đầu bảng định danh context/phiên bản ghi lô | Giữ sổ mỗi kỳ, thay GV không đổi điểm. **ESSENTIAL** |
| `CTBANGDIEMMON` | `(MaBangDiem,MaHocSinh)` → `BANGDIEM,XEPLOP` | Nhiều học sinh trong một sổ, nullable hai điểm thành phần | Giữ điểm gốc theo roster. **ESSENTIAL** |
| `BAOCAOTKMON` | `MaBaoCaoTKMon` → `HOCKY,MONHOCKY,TAIKHOAN` | Head môn, định danh lần lập, tên môn chụp và idempotency | Nhiều snapshot bất biến. **ESSENTIAL** cho YC5.1 |
| `CTBAOCAOTKMON` | `(MaBaoCaoTKMon,MaLop)` → head môn, `LOP` | Hàng aggregate theo lớp, lọc phạm vi và kiểm năm bằng FK | Giữ nhãn/số liệu riêng từng lớp. **ESSENTIAL** cho đọc theo phạm vi |
| `BAOCAOTKHOCKY` | `MaBaoCaoTKHocKy` → `HOCKY,TAIKHOAN` | Head kỳ, tập môn snapshot thay cho một môn trực tiếp | Giữ danh mục và ngưỡng khi tính. **ESSENTIAL** cho YC5.2 |
| `CTBAOCAOTKHOCKY` | `(MaBaoCaoTKHocKy,MaLop)` → head kỳ, `LOP` | Hàng theo lớp của kết quả kỳ, có cùng hình dạng với loại môn nhưng khác chủ sở hữu và số liệu | Giữ aggregate kỳ. **ESSENTIAL** trong thiết kế hai cặp bảng |
| `NHATKYNGHIEPVU` | `MaSuKien` → `TAIKHOAN` nullable | Truy vết thao tác có cấu trúc, độc lập debug log và bảng nghiệp vụ | Append-only với app, giữ trước/sau; retention chờ duyệt. **SUPPORTING**, cần theo yêu cầu governance |
| `SCHEMA_MIGRATIONS` | `version` → — | Thứ tự, checksum, marker lỗi và fingerprint | Bảo toàn lịch sử triển khai. **SUPPORTING**, cần cho migration runner |

Hai cặp báo cáo có hình dạng lặp nhưng grain tổng kết khác nhau. Hợp nhất có thể thực hiện bằng discriminant, CHECK/FK tương ứng và mapping ID hai dãy, nhưng sẽ đổi contract lịch sử. Giữ hai cặp cho đến khi có yêu cầu thực tế. DAL hiện đã gom luồng thao tác bằng bảng tên được whitelist. Các khóa năm/kỳ/lớp lặp trong grade và roster nhằm cho phép FK ghép ngăn context sai. Đây là phép lặp có ràng buộc, không phải hai nguồn dữ liệu tự do thay đổi.

## 4. Ranh giới và điểm cần tinh giản

| Mức | Phát hiện cụ thể | Xử lý đề xuất |
| --- | --- | --- |
| **ESSENTIAL / PENDING** | `academicRepository.addEnrollment/writeGrade` bắt buộc đi qua transaction helper nhưng không tự kiểm capacity, actor, kỳ đóng hay version. `setAccountLocked` là câu UPDATE có version, chưa bắt buộc gọi `lockAdminInvariant` | BUS phải giữ chuỗi thao tác trong cùng transaction và viết test âm trước khi mở API. Giữ repository làm lớp persistence, tránh tiêu chuẩn hóa nghiệp vụ vào SQL từng hàm |
| **ESSENTIAL / PENDING** | `readSnapshot` lọc theo lớp nhưng danh tính/subject scope không được tự xác minh. `assignedStudents` trả hợp các lớp theo hai loại phân công; Student `results` nhận ID từ caller | Kiểm tra quyền ở BUS theo actor, kỳ, môn và lớp trước truy vấn. Không cho profile ID hoặc dãy lớp từ client làm quyền quyết định |
| **ESSENTIAL / PENDING** | Quyền app trên head/detail báo cáo có INSERT. Không có seal ở DB để ngăn thao tác SQL khác chèn thêm dòng vào snapshot đã tồn tại; repository chỉ chèn trong giao dịch tạo | Giữ mutation path duy nhất qua `insertSnapshot` và test chống thêm dòng sau khi chốt ở tầng được duyệt. Chỉ cân nhắc seal DB nếu cần enforce cả ngoài app |
| **SUPPORTING** | `index.js` chứa hai query ngoài repository. `SELECT 1` là log kết nối startup, `/api/ready` kiểm dòng policy và không xác nhận toàn bộ migration hoặc quyền ghi | Tách health check hạ tầng khi API cần dependency abstraction. Có thể bỏ startup probe trùng phần kiểm kết nối nếu readiness được giám sát. Không coi readiness là kiểm thử toàn vẹn |
| **REDUNDANT nhẹ** | Helper `first` lặp trong hai repository. `lockTeaching/lockHomeroom` và `replace...` lặp SQL lấy slot, với projection khác nhẹ. Chưa thấy caller của hai phương thức lock ngoài định nghĩa | Gom trong từng repository khi chốt caller BUS và thứ tự khóa, hoặc bỏ API bề mặt không dùng sau khi xác nhận contract. Chưa cần tầng query builder |
| **OPTIONAL** | `local.js` dùng factory pool trong module có default pool khởi tạo lười. CLI cũng import module migration có default pool. Không thấy vòng import tĩnh trong server | Giữ một factory và một instance runtime khi có lý do thực tế, ví dụ cấu hình CLI gây lỗi hoặc cần test lifecycle. Scope hiện nhỏ, chưa cần refactor |
| **OPTIONAL / PENDING** | Một số phương thức chưa có caller runtime: `insertStudent`, `termSubjects`, profile GV, guard Admin cuối và các phương thức lock riêng. Benchmark/test sử dụng nhiều phương thức khác; runtime Express mới gọi pool | Phân loại đây là hợp đồng Phase 12.3, chưa coi là nghiệp vụ đã chạy. Ưu tiên test mỗi phương thức khi BUS có caller thật, không mở thêm CRUD dự đoán |
| **SUPPORTING / rủi ro portability** | Runner checksum theo byte file SQL. Windows autocrlf/LF có thể gây checksum mismatch giữa hai máy dù SQL tương đương. Parser dùng quy ước chấm phẩy cuối dòng, phù hợp 001–004 hiện tại | Chốt line endings riêng cho SQL trước khi phát hành migration, hoặc duyệt kế hoạch chuyển checksum v1. Không chỉnh file migration đã áp âm thầm. Mở rộng parser chỉ nếu schema cần trigger/procedure |
| **SUPPORTING / rủi ro vận hành** | `recovery-test.sh` cấp quyền đọc schema restore cho tài khoản migration; revoke thực hiện theo runbook. Runner local chỉ cho `tssis_dev/tssis_test`. Fixture benchmark có mốc năm và tên cố định để tránh nhập nhầm, không phải kho dữ liệu chính thức | Đưa revoke và quản lý bản sao vào checklist vận hành, khóa ownership fixture rõ nếu chia sẻ môi trường. Workflow nâng cấp DB thật đòi gate riêng |

Không phát hiện repository legacy trùng CRUD trong `server/repositories`; bản cũ chỉ có skeleton. Hai file SQL legacy và migrations mới là hai baseline có mục đích khác, runner mới không tự áp schema legacy. Cơ chế chuẩn hóa điểm ở DAL và kiểm hợp lệ ở demo frontend chỉ phục vụ hợp đồng/preview, không có hai implementation tính TB ở backend. Không phát hiện vòng import tĩnh, nhánh unreachable rõ ràng hoặc giá trị secret hardcode trong source đã review. Các hằng số version image, schema names, giới hạn pool/retry, mã fixture và cổng test có phạm vi vận hành rõ. Giữ cấp quyền, kiểm khóa ngoại, migration journal, audit và backup. Tránh thêm framework DAL chung, bảng cấu hình thứ hai, bảng idempotency toàn cục hoặc phiên bản assignment mới trước khi có use case đã duyệt.

## 5. Production, dev và test

`npm start` chạy `server/index.js`, nạp config/pool, không gọi migration, seed, test, benchmark, backup hay dictionary generator. Test DB là script riêng, chỉ chọn schema `tssis_test` bằng pool local, fixture dùng dữ liệu giả lập. Compose bootstrap và grants thuộc vận hành. `server/mysql/benchmark.js` tạo dữ liệu giả trực tiếp trong test DB. Restore dùng schema riêng. Tệp SQL versioned, seed tham chiếu và test fixtures là source cần giữ, không phải dump hoặc dữ liệu benchmark xuất ra.

`.env.mysql.phase122`, `server/.env`, build output và dependencies nằm ngoài Git. Mẫu env để trống mật khẩu. Dump kiểm thử được ghi ra ngoài repo. Review không thấy dump, log hay credential file trong danh sách ứng viên commit. Phân quyền DB app không đọc hash, không có DELETE audit hoặc UPDATE snapshot theo test đã ghi. Auth thật và chính sách backup/retention production vẫn chờ triển khai.

## 6. Kiểm chứng và mức sẵn sàng

| Bằng chứng | Lượt review này |
| --- | --- |
| **MySQL trực tiếp, chỉ đọc** | MySQL **8.4.8**, `tssis_test` có **21 bảng**, **149 cột**, **31 FK**, seed hiện có 3 khối và 1 dòng policy. Journal đủ 001–004 có thời điểm áp và fingerprint vật lý khớp |
| **Test chạy lại không ghi DB** | **32/32 frontend**. Backend thuần **4 đạt, 1 suite MySQL skip có chủ đích**. `git diff --check` đạt |
| **Bằng chứng từ lần triển khai** | **14/14 backend** bao gồm suite MySQL. Seed chạy lại, schema drift, lock timeout, deadlock, race sĩ số/version, app restart, restart/recreate MySQL giữ volume và restore đối chiếu 31 FK theo [nền tảng Phase 12.2](DATABASE_FOUNDATION.md#kết-quả-kiểm-chứng-thực-tế). Các thao tác ghi/restart/restore này không chạy lại trong review |

Có thể bắt đầu Phase 12.3 với các workflow có yêu cầu rõ và schema kiểm thử. Trước khi bật ghi thật, cần chốt transaction choreography cho sĩ số, quyền Teacher, last Admin và snapshot. Trước migration legacy, cần quyền đọc đúng instance và mapping được duyệt. Quyết định còn mở gồm 9 môn, môn theo khối, chuyển lớp giữa kỳ, hiệu lực phân công lịch sử, scale/làm tròn cuối, xử lý snapshot cũ và vòng đời tài khoản. Các đề xuất tinh giản ở mục 4 không yêu cầu xóa bảng hoặc thay schema trong lượt này.
