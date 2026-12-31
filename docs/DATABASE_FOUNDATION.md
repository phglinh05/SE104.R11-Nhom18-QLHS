# TS SIS — Nền tảng MySQL và DAL Phase 12.2

Phạm vi triển khai là schema mới của TS SIS trên MySQL 8.4.8. Schema, dữ liệu và seed cũ vẫn ở [database.sql](../server/database.sql) và [seed.sql](../server/seed.sql). Các quyết định nghiệp vụ còn mở theo [ma trận 15 quyết định](DATABASE_DESIGN_DECISIONS.md). Kiểu cột, khóa, CHECK, index và ERD vật lý lấy trực tiếp từ MySQL trong [Từ điển dữ liệu](DATABASE_DATA_DICTIONARY.md).

## Mô hình và vòng đời

Về khái niệm, một học sinh có một hồ sơ, các lần xếp lớp thuộc từng kỳ, điểm thuộc roster và môn áp dụng. Giáo viên là hồ sơ riêng với các phân công theo năm hoặc kỳ. Tài khoản xác định quyền nghiệp vụ và liên kết tùy vai trò. Tổng kết là chứng từ có các hàng số liệu tại lúc lập.

| Bảng | Phân loại / nguồn có thẩm quyền | Chủ sở hữu, vòng đời và độ nhạy |
| --- | --- | --- |
| `KHOI` | Master, danh mục khối | Admin quản lý danh mục chuẩn. Giữ khóa đã tham chiếu. Nội bộ |
| `NAMHOC` | Ngữ cảnh, năm và ngày bắt đầu/kết thúc | Admin cấu hình. Khóa ổn định và giữ mọi năm. Nội bộ |
| `HOCKY` | Ngữ cảnh, kỳ và chính sách đã chốt | Admin cấu hình. Kỳ thuộc một năm, dùng ngày hiệu lực và trạng thái; kỳ đã chốt giữ ngưỡng. Nội bộ |
| `LOP` | Ngữ cảnh, lớp theo năm | Admin quản lý. Tên duy nhất trong năm. Khi ngừng hoạt động, giữ khóa của lớp cũ. Sĩ số lấy từ roster. Nội bộ |
| `HOCSINH` | Master, hồ sơ học sinh ổn định | Admin tiếp nhận và cập nhật hồ sơ, quyền xem theo phạm vi. Giữ ID giữa các năm. Ngày sinh, email, địa chỉ và hồ sơ là dữ liệu hạn chế |
| `XEPLOP` | Lịch sử/giao dịch, nguồn roster | Admin ghi. Một học sinh có tối đa một dòng mỗi kỳ. Lên lớp và đổi lớp qua kỳ mới tạo dòng mới. FK điểm chặn thay lịch sử đã tham chiếu. Hạn chế |
| `MONHOC` | Master, định danh môn | Admin quản lý. Ngừng hoạt động giữ môn và mọi FK. Nội bộ |
| `MONHOCKY` | Ngữ cảnh, môn có trong kỳ | Admin cấu hình trước khi chốt kỳ. Giữ dòng lịch sử và trạng thái tham gia tổng kết. Phân loại theo khối còn chờ căn cứ. Nội bộ |
| `GIAOVIEN` | Master, hồ sơ giáo viên | Admin quản lý. Mã ổn định, deactivation giữ FK và audit. Tên/email hạn chế |
| `PHANCONGCHUNHIEM` | Giao dịch, người chủ nhiệm hiện hành của lớp/năm | Admin ghi. Thay hoặc bỏ gán giữ dữ liệu trước/sau trong audit DAL. Quyền xem theo khoảng hiệu lực trong năm còn chờ duyệt. Hạn chế |
| `PHANCONGGIANGDAY` | Giao dịch, GV hiện hành của slot lớp–môn–kỳ | Admin phân công; T chỉ sửa điểm trong slot còn hợp lệ. Thay hoặc bỏ gán ghi audit nguyên tử, lịch sử slot cũ giữ riêng theo kỳ. Hạn chế |
| `TAIKHOAN` | Bảo mật, tài khoản và liên kết | Admin quản lý nội bộ, khóa thay cho xóa; audit và báo cáo giữ FK actor. Email chuẩn hóa, tên đăng nhập và link là duy nhất theo phạm vi đã mô hình hóa. Hash bí mật, repo metadata và app DB account không đọc/ghi cột hash |
| `THAMSO` | Cấu hình, policy hiện hành | Admin cập nhật dòng 1 có version. Seed tạo dòng, app không có quyền xóa. Thay đổi không ghi đè điểm hoặc snapshot. Nội bộ |
| `BANGDIEM` | Giao dịch, context và version sổ điểm | A/T ghi theo quyền. Một đầu cho mỗi lớp–môn–kỳ. Giữ lịch sử. Hạn chế |
| `CTBANGDIEMMON` | Giao dịch, điểm nguồn | A/T ghi lô, S chỉ xem của mình sau khi có authorization. FK tới roster và đầu bảng. Điểm là dữ liệu hạn chế |
| `BAOCAOTKMON` | Snapshot, context/metadata môn tại lúc lập | Admin tạo, giới hạn đọc theo role ở BUS. Không có UPDATE/DELETE cho app. Tổng hợp nội bộ |
| `CTBAOCAOTKMON` | Snapshot, số liệu từng lớp | Chi tiết được lưu cùng đầu, không có PII từng học sinh; app chỉ đọc/thêm. Nội bộ |
| `BAOCAOTKHOCKY` | Snapshot, context/metadata kỳ và danh mục môn đã chụp | Admin tạo, role Teacher đọc theo chủ nhiệm đã được xác minh ở BUS. App chỉ đọc/thêm. Nội bộ |
| `CTBAOCAOTKHOCKY` | Snapshot, số liệu kỳ theo lớp | Nhãn và số liệu giữ tại thời điểm tạo, app chỉ đọc/thêm. Nội bộ |
| `NHATKYNGHIEPVU` | Audit, thay đổi có cấu trúc | DAL append cùng giao dịch, app chỉ INSERT. Chỉ người vận hành có quyền riêng đọc. Điểm cũ/mới và liên kết nghiệp vụ là dữ liệu hạn chế |
| `SCHEMA_MIGRATIONS` | Hạ tầng, thứ tự và fingerprint | Chỉ tài khoản migration cập nhật. Giữ dấu lỗi và checksum để đối soát |

Hồ sơ học sinh có thể được tiếp nhận trước khi có roster. Năm mới và lên lớp dùng cùng ID. Schema có thể tra cứu các kỳ đã tham gia. Migration 005 thêm `HOCSINH.NgayNghi` và `LyDoNghi` (Nghỉ học, Chuyển trường). Học sinh nghỉ trước hoặc trong một kỳ thì không còn trong roster, sĩ số và tỷ lệ của kỳ đó; kỳ đã học xong, điểm và báo cáo đã lưu được giữ. Migration 007 thêm lý do Buộc thôi học, `GhiChuNghi` (trường chuyển đến hoặc số quyết định) và `NgayTotNghiep`. Tốt nghiệp chỉ xác nhận được khi cả năm đã chốt và học sinh hoàn thành lớp 12; roster và điểm năm cuối giữ nguyên, tài khoản bị khóa. Chốt học kỳ ghi `DaChot`, `NgayChot` cùng ngưỡng và phiên bản quy định đang áp dụng, sau đó mọi thao tác ghi điểm, phân công, xếp lớp của kỳ bị từ chối; học sinh nghỉ sau ngày chốt vẫn được giữ trong danh sách của kỳ đó. Chuyển lớp giữa kỳ vẫn **PENDING APPROVAL**. Dữ liệu đã nhập điểm không được đổi lớp bằng cách sửa trực tiếp roster.

Đề xuất xác định ngữ cảnh mặc định ở BUS từ kỳ mở có ngày hiện hành, dùng múi giờ trường khi đổi ngày. Nếu không tìm được duy nhất một kỳ, yêu cầu người dùng chọn ID. Ràng buộc ngày của kỳ nằm trong năm, không chồng kỳ cùng năm và đóng kỳ đồng bộ với writer là validation transaction tại Phase 12.3. API truyền ID kỳ rõ ràng, kể cả khi UI chỉ hiển thị I/II.

### Chuẩn hóa và khác biệt với bản đề xuất

- **1NF/2NF.** Môn trong kỳ, roster, phân công và điểm là dòng riêng. Hai điểm thành phần thuộc khóa bảng–học sinh và có tên nghiệp vụ cố định. Metadata danh mục và audit trước/sau trong JSON là giá trị nguyên khối, không dùng làm nguồn JOIN hoặc danh mục hiện hành.
- **3NF và BCNF.** Tên lớp, môn và hồ sơ tập trung ở master. Các bảng quan hệ có khóa candidate theo toàn bộ grain của nghiệp vụ. Đầu bảng điểm giữ khóa lớp–môn–kỳ. Detail dùng PK ghép thay ID kỹ thuật riêng trong schema mới. Giá trị TB động được tính ở BUS khi tích hợp, giúp loại bỏ bản sao điểm trung bình có thể lệch.
- **Ngoại lệ có chủ đích.** `MaNamHoc` và context lớp/kỳ lặp trong một số bảng để dùng FK ghép, nên các projection đó có phụ thuộc suy ra. FK đồng nhất bảo vệ mỗi bản sao tại DB. Dữ liệu email tài khoản T/S dùng projection phục vụ uniqueness toàn hệ thống, Phase 12.3 phải cập nhật email nguồn và projection trong cùng giao dịch. Snapshot cố tình giữ tên, ngưỡng, phiên bản tính và số liệu cùng thời điểm.
- **So với ERD đề xuất.** Giữ 19 entity nghiệp vụ, thêm audit và journal thành 21 bảng vật lý. Bỏ `DiemTB` lưu trực tiếp và ID riêng của ba bảng chi tiết ở schema **mới**. Điểm cũ, TB cũ, ID báo cáo chi tiết và giá trị tỷ lệ legacy vẫn thuộc nguồn cũ. Cần mapping riêng trước chuyển dữ liệu. Không cấp tài khoản production từ mẫu demo.

### Ma trận invariant

| Quy tắc | Ranh giới có thẩm quyền |
| --- | --- |
| Đúng năm/kỳ/lớp, môn áp dụng, roster của điểm | UNIQUE/FK ghép. Việc khóa mở kỳ và điều kiện gán do BUS kiểm tra cùng giao dịch |
| Điểm NULL, 0–10, scale | CHECK có chủ đích chấp nhận SQL UNKNOWN cho NULL. DAL chỉ nhận chuỗi thập phân chính xác hoặc null, chặn làm tròn im lặng do CAST cột. UI preview chỉ hỗ trợ nhập liệu |
| Công thức | BUS dùng số nguyên theo phần trăm. Tử số mỗi môn là `shortCents + 2 × periodCents`, mẫu số 3. TB kỳ lấy trung bình các TB môn khi đủ tập môn áp dụng. TB làm tròn nửa lên 2 chữ số rồi mới so ngưỡng, nên số hiển thị và kết quả luôn khớp; TB kỳ vẫn tính từ TB môn chưa làm tròn. Báo cáo lưu từ đây có `PhienBanTinh` là `round2-v1` |
| Sĩ số, phân công, Admin cuối | Transaction khóa dòng lớp như mutex cho sĩ số, phiên bản slot tránh ghi đè, UNIQUE chủ nhiệm theo năm. Trước khi khóa/hạ quyền Admin, khóa sentinel THAMSO rồi đếm lại Admin. AuthZ thuộc service/API |
| Tên đăng nhập, email liên kết, đúng vai trò | UNIQUE chuẩn hóa, hai FK nullable UNIQUE, CHECK role–profile. NULL ở khóa UNIQUE cho phép nhiều tài khoản không có hồ sơ loại đó. Quy tắc projection và khóa/hết phiên chốt ở Phase 13 |
| Snapshot | Head và chi tiết cùng transaction, idempotency theo loại–actor–key và so fingerprint. CHECK số lượng, cặp NULL/sĩ số và tỷ lệ được làm tròn đến 0,01. Quy tắc snapshot từ preview, sửa sai và lưu thay thế chờ duyệt. FK lịch sử dùng mặc định RESTRICT |
| Audit | Allowlist theo miền dữ liệu và kiểu, append-only đối với app. Thay phân công lưu trước/sau trong cùng transaction. Nghiệp vụ nhập điểm/xếp lớp/tham số gọi append qua cùng connection. Không thu thập password, hash, token, tên, email hoặc nội dung lỗi thô. Actor null được dùng cho nội bộ chưa xác thực, chưa có attribution đáng tin cậy trong production |

## Môi trường và thao tác phát triển

Docker Compose dùng MySQL **8.4.8** theo digest, InnoDB mặc định, `utf8mb4_vi_0900_ai_ci`, SQL mode nghiêm ngặt và UTC. Schema `tssis_dev` và `tssis_test` dùng chung instance cục bộ, riêng quyền. Database bind **127.0.0.1:33326** và volume đặt tên theo Compose project. Docker health dò listener, endpoint `/api/ready` dùng truy vấn tham số cố định kiểm tra dòng cấu hình; `/api/health` kiểm tra tiến trình.

Tạo tệp local `.env.mysql` theo [mẫu Compose](../server/mysql/.env.example) với mật khẩu riêng, ngẫu nhiên. Các tài khoản ngoài root dùng tối thiểu 24 ký tự thuộc alphabet của bootstrap. Sau đó chạy tại root repository.

```powershell
docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 up -d --wait
node --env-file=.env.mysql server/mysql/setup.js dev
node --env-file=.env.mysql server/mysql/setup.js test
docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 exec -T mysql sh /opt/tssis/grant-app.sh tssis_dev
docker compose --env-file .env.mysql -f compose.mysql.yml -p tssis-phase122 exec -T mysql sh /opt/tssis/grant-app.sh tssis_test
node --env-file=.env.mysql --test --test-isolation=none server/test/mysql.test.js
node --env-file=.env.mysql server/mysql/benchmark.js
```

Client không nhận DB credentials. Cấu hình server theo [mẫu môi trường](../server/.env.example), dùng tài khoản app. Pool giới hạn kết nối, hàng đợi và timeout, giữ DATE/DATETIME/DECIMAL dưới dạng chuỗi. DTO sẽ chuẩn hóa ISO khi cần. DB session ghi UTC. Tài khoản migration chỉ có quyền trong schema đích. Tài khoản backup chỉ có SELECT. App có quyền thêm báo cáo và audit, cột hash dành cho quyền riêng khi triển khai Phase 13. Môi trường triển khai ngoài máy dev cần chốt TLS với CA, mạng riêng, mã hóa lưu trữ, quản lý secret, quyền backup và hạn lưu.

### Migration và kiểm soát nguồn dữ liệu

Runner chấp nhận đích local theo tên rõ ràng và version 8.4, khóa theo schema, ghi marker trước DDL, xác minh thứ tự và SHA-256 migration, so fingerprint của `SHOW CREATE TABLE`. Runner dừng khi schema có bảng mà thiếu journal, có thay đổi tay hoặc bước dở. Chưa có adapter nâng cấp legacy vì nguồn dữ liệu thật, năm/kỳ và mapping chưa duyệt. Các migration 001–003 tạo schema mới, 004 siết tỷ lệ, 005 thêm trạng thái nghỉ học, 006 thêm bảng `QUYENGIAOVIEN` (quyền bổ sung cho giáo viên), 007 thêm `GhiChuNghi`, `NgayTotNghiep`, `HOCKY.NgayChot` và lý do Buộc thôi học, 008 và 009 thêm điểm cuối kỳ và nhiều cột điểm, 010 chuyển điểm sang `DIEMTHANHPHAN` (mỗi điểm một dòng), thêm `LOAIDIEM` (số cột, hệ số hiện hành), `LOAIDIEMHOCKY` (số cột, hệ số đã giữ của học kỳ đã chốt) và điểm tối thiểu, tối đa trong `THAMSO`. Sau khi chạy 010 phải chạy lại `grant-app.sh`. Seed chuẩn chỉ khởi tạo khối và quy định được đề cập trong tài liệu trước, không tạo 9 môn. Test và benchmark tạo fixture độc lập, tách khỏi seed. Trình tự migration thật và cách xử lý dòng chưa xác định được ghi trong [ma trận thiết kế](DATABASE_DESIGN_DECISIONS.md#5-migration-plan-để-duyệt).

### Hợp đồng DAL cho Phase 12.3

| Repository | Ngữ cảnh sử dụng |
| --- | --- |
| `academicRepository` | Profile, tìm theo tiền tố đã escape, roster, lịch sử, slot Teacher, kết quả và gradebook. BUS chuẩn hóa mã, scope và filter, so điểm chính xác; giữ transaction qua lock lớp/kỳ, lock hồ sơ, insert roster, tăng version đầu bảng và ghi lô |
| `administrationRepository` | Metadata account, teacher, policy, khóa Admin cuối, phân công có version. Lấy trạng thái actor từ Auth Phase 13, kiểm tra role ở BUS và xử lý relink/email projection trong cùng transaction |
| `reportRepository` | Insert cả snapshot trong connection transaction, idempotency key + fingerprint, đọc theo danh sách lớp đã được BUS cho phép. BUS phát hành preview có canonical calculation và authorize actor trước khi ghi |
| `appendAudit` | Dùng trong transaction của mutation, trả tài nguyên/ràng buộc thay đổi dưới dạng metadata an toàn. Audit business xem theo quyền vận hành. Chưa có UI hoặc API audit |
| `inTransaction` | REPEATABLE READ, khóa trước đọc lại dữ liệu ghi. Với read-only sử dụng consistent snapshot. Chỉ retry bằng opt-in khi work đã rollback rõ ràng, không retry khi commit lỗi. Phân loại deadlock, timeout, duplicate, FK/CHECK, conflict và connection failure |

Restore, migration và nghiệp vụ có vai trò DB tách nhau. Các query scope chịu trách nhiệm ở BUS với actor đã xác thực. Không dùng route guard thay dữ liệu phân quyền. Nhiều thao tác cần một consistent read hoặc transaction dùng chung connection do BUS điều phối.

## Backup, restore và vận hành

Tạo full backup hằng ngày và trước migration là đề xuất vận hành. RPO 24 giờ chỉ là mục tiêu ban đầu khi chu kỳ backup đã được kiểm chứng. RTO production chờ đo khi restore trên dữ liệu đại diện. Binary logs và PITR có thể được duyệt riêng nếu cần giảm RPO. Bản backup cần mã hóa và nằm ngoài storage chính, với quyền đọc giới hạn và thời hạn lưu do trường duyệt. Nhật ký chỉ ghi ID job, timestamp UTC, checksum, kích thước, kết quả và thời lượng.

1. Xác minh project, container và schema nguồn. Dùng tài khoản backup tạo dump với `--single-transaction --no-tablespaces --skip-lock-tables --set-gtid-purged=OFF`. Tạo thêm bản schema bằng `--no-data`. Nếu thêm trigger trong phase khác, cập nhật người dùng backup và kiểm chứng lại đầy đủ đối tượng. Giữ bản dump ngoài named volume và kiểm tra SHA-256.
2. Tạo schema restore mới với cùng collation. Import bằng tài khoản quản trị chỉ ở schema restore. Dump phải chọn một database theo tên thông thường, để file không chứa `USE` nguồn hoặc `CREATE DATABASE`. Không restore đè nguồn. Không điền mật khẩu bằng tham số CLI hoặc đưa dump vào Git.
3. Cấp SELECT tạm ở schema restore cho người kiểm thử. Chạy `node --env-file=.env.mysql server/mysql/compare-restore.js tssis_restore_<timestamp>` để so DDL, số hàng, các giá trị điểm, snapshot và FK roster. Thu hồi quyền tạm và quản lý bản thử theo chính sách. Quy trình không dùng `down -v`.

### Giới hạn release

- **PENDING APPROVAL** · Danh mục chín môn, môn theo khối nếu có, mapping legacy, thay lớp giữa kỳ, hiệu lực quyền giáo viên khi thay slot, precision/rounding cuối, churn tài khoản liên kết, correction/report supersession, hạn lưu và quy trình xóa được duyệt.
- **NOT TESTED** · Auth production, khôi phục PITR và RPO/RTO trên dữ liệu thật. Danh mục điểm, roster và báo cáo cũ chưa được chuyển.

## Kết quả kiểm chứng thực tế

MySQL **8.4.8**, Docker Engine **29.6.2** trên Windows/Docker Desktop, máy ảo Docker x86_64 có **16 CPU** và **8.128.192.512 byte RAM**. Container dự án publish đúng **127.0.0.1:33326**. Instance khác trên 3306 được giữ nguyên. Probe pool cấu hình QLHS cũ trả **ER_ACCESS_DENIED_ERROR**, nên danh sách bảng và dữ liệu của instance gốc vẫn chưa được xác minh.

| Gate | Trạng thái và bằng chứng |
| --- | --- |
| 1 · Environment | **VERIFIED** trên MySQL 8.4.8 biệt lập. Pool tới schema dev/test và readiness Express HTTP 200 đã được kiểm thử. Schema gốc **BLOCKED** do quyền |
| 2 · Model | **VERIFIED** metadata vật lý 21 bảng, 149 cột đối chiếu từ DB thật và migration. Chính sách nghiệp vụ lịch sử còn **PENDING APPROVAL** |
| 3 · Integrity | **VERIFIED** trong phạm vi kiểm thử DB/DAL: UNIQUE, FK roster/cross-year, CHECK giá trị, NULL/0, role–profile, lớp rỗng, tỷ lệ và parity quanh ngưỡng. Quy tắc đa dòng do BUS tiếp tục hoàn tất |
| 4 · Migration | **PARTIAL**. Fresh dev/test qua 001–003, incremental 004 và chạy lại seed/migration đạt. Runner đã từ chối index drift được thêm thử và pass sau khi gỡ riêng index đó. Baseline upgrade dữ liệu hiện hữu **BLOCKED** vì chưa xác minh quyền và chưa duyệt mapping |
| 5 · Persistence | **VERIFIED**. Đọc cùng fixture qua hai tiến trình Express có PID khác nhau, restart MySQL và recreate container đúng project. Container ID đổi, volume `tssis-phase122_mysql-data` giữ nguyên. Đã xóa riêng hai probe sau mỗi phép thử |
| 6 · DAL | **VERIFIED** cho nhóm method đã triển khai trên MySQL. Kiểm thử read, version, scope query, cập nhật projection, insert snapshot và audit. BUS/API nghiệp vụ chưa triển khai |
| 7 · Concurrency | **VERIFIED** cho tranh sĩ số, cập nhật cùng gradebook, thay phân công và lưu lặp snapshot. Test tạo deadlock thật và lock timeout rồi xác minh pool tiếp tục dùng được. Test hàm kiểm tra retry và commit không rõ kết quả. Transaction snapshot chỉ đọc đã từ chối UPDATE |
| 8 · Recovery | **VERIFIED** với fixture. Full dump **3.888.859 byte**, schema dump **25.555 byte**, đều sao chép ra ngoài volume và có SHA-256. Restore sang schema mới `tssis_restore_20261216084338`. Dump + import ~**3,55 giây**. Đã đối chiếu DDL, metadata charset/collation, fingerprint, số lượng 21 bảng, điểm, hai loại báo cáo và **31 FK**. Bản restore có **120.004** dòng điểm, **7** báo cáo môn và **2** báo cáo kỳ. Không dùng thời gian này làm RTO production |
| 9 · Security | **VERIFIED** quyền local và giới hạn mạng, cột hash bị từ chối với app, app không có DELETE audit hoặc UPDATE snapshot. TLS ngoài máy dev, hạn lưu, mã hóa bản sao và định danh actor production **PENDING APPROVAL** |
| 10 · Backend readiness | **VERIFIED** ở mức bàn giao DAL, nối tiếp hợp đồng Phase 12.3 bên trên. Kiểm tra dự án ghi nhận **14/14** backend test và **32/32** frontend test. Build, lint và `git diff --check` đạt. Build có cảnh báo chunk frontend khoảng 599 kB |

### Chỉ mục và đo truy vấn

Fixture benchmark mô phỏng **3.000 học sinh**, hai năm, **75 lớp mỗi năm**, 200 giáo viên, 10 môn giả lập, bốn kỳ, **120.000 dòng điểm**. Báo cáo và account dùng fixture nghiệp vụ riêng, số lượng nhỏ. Mỗi repository operation chạy 30 lượt sau warm-up qua TCP loopback, gồm chi phí Node và mysql2. Đây là phép đo local, không phải khả năng chịu tải nhiều người dùng.

| Truy vấn | Median / p95 (ms) | Khóa chủ đạo hoặc ghi chú |
| --- | ---: | --- |
| Tìm học sinh theo tiền tố | 1,31 / 3,08 | `ix_hocsinh_ten`, tìm giữa chuỗi và phân trang sâu cần đo riêng |
| Hồ sơ học sinh | 1,39 / 3,02 | PK học sinh |
| Roster lớp/kỳ | 1,21 / 3,23 | EXPLAIN dùng `ix_xeplop_lop_ky`, truy cập ref, 40 hàng ước lượng |
| Slot theo giáo viên/kỳ | 1,71 / 8,78 | EXPLAIN dùng `ix_giangday_gv_ky`, truy cập ref, 4 hàng |
| Học sinh theo phân công | 1,10 / 1,56 | Ghép tập lớp theo GV rồi tra roster, có limit |
| Bảng điểm | 0,90 / 1,11 | EXPLAIN đầu bảng dùng UNIQUE lớp–kỳ–môn; detail dùng PK, 40 hàng |
| Kết quả cá nhân | 0,79 / 1,26 | Tập môn theo kỳ, tra roster và PK bảng–học sinh |
| Lịch sử xếp lớp | 0,73 / 1,29 | EXPLAIN dùng khóa có tiền tố `MaHocSinh`, 4 hàng |
| Đọc snapshot | 2,50 / 5,22 | Hai truy vấn head và detail, PK báo cáo–lớp |
| Tài khoản | 1,50 / 4,61 | UNIQUE tên đăng nhập chuẩn hóa |

Các chỉ mục báo cáo có tiền tố kỳ và thứ tự ngày/ID. Chưa đo phân trang sâu, báo cáo quy mô lớn hoặc tải nhiều người đọc/ghi. Xem chỉ mục thực tế trong [Từ điển dữ liệu](DATABASE_DATA_DICTIONARY.md).
