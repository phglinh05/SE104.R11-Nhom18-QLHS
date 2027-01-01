# TS SIS — Danh mục hợp đồng API đề xuất

Các thay đổi liên quan đến năm, kỳ, roster, độ chính xác và snapshot còn chờ duyệt trong [đề xuất thiết kế Phase 12.2](DATABASE_DESIGN_DECISIONS.md).

Các hợp đồng repository đã triển khai và kết quả MySQL nằm trong [Nền tảng Phase 12.2](DATABASE_FOUNDATION.md#hợp-đồng-dal-cho-phase-123). Inventory này tiếp tục mô tả endpoint nghiệp vụ đề xuất.

Phần đầu tài liệu ghi đề xuất ban đầu của Phase 12.1. Các phần hợp đồng đã triển khai nằm bên dưới. Xem [ma trận quyền](design/ROLE_PERMISSION_MATRIX.md), [từ điển dữ liệu](DATABASE_DATA_DICTIONARY.md) và [quyết định thiết kế](DATABASE_DESIGN_DECISIONS.md).

## Quy ước dùng chung

- Tiền tố `/api`. Ký hiệu **A/T/S** tương ứng ADMIN/TEACHER/STUDENT. Giáo vụ hiện dùng ngữ cảnh Admin trong demo. Ký hiệu **—** trong cột giao dịch nghĩa là đọc, không cần transaction ghi. Nhiều truy vấn phục vụ cùng kết quả tính toán dùng cùng ngữ cảnh đọc nhất quán.
- JSON dùng ID từ backend. Query ID chỉ định phạm vi yêu cầu, còn danh tính lấy từ phiên. Danh sách dùng `{ items, page, pageSize, total }` khi phân trang, tính `total` sau khi lọc quyền. DTO chỉ trả cột phù hợp vai trò. Dùng whitelist sort và bộ lọc. Ngày sinh là `YYYY-MM-DD`, thời điểm ISO, điểm trống là `null`. Chuẩn hóa biểu diễn decimal ở DAL sau khi chốt độ chính xác.
- Lỗi `{ error: { code, message, fields? } }`. `400` sai hình dạng request, `401` thiếu/hết phiên hoặc phiên bị thu hồi, `403` sai vai trò hoặc mất quyền thao tác, `404` bản ghi không tồn tại hoặc nằm ngoài phạm vi đọc, `409` trùng/xung đột phiên bản hoặc vi phạm invariant, `422` vi phạm quy tắc dữ liệu, `503` phụ thuộc chưa sẵn sàng. Các mã ở bảng bổ sung cho lỗi chung. Không trả bí mật, stack trace hoặc dữ liệu làm lộ bản ghi ngoài quyền.
- Ghi có version khi chỉnh sửa tài nguyên đã đọc. Accept idempotency key cho các thao tác tạo mới cần chống lặp do retry. Server tạo timestamp, TB, tỷ lệ và snapshot. Client không gửi giá trị đã tính làm nguồn dữ liệu.

## Hồ sơ, danh mục và phân công

| Method / endpoint | Request → response | Validation, role và scope | Service / repositories dự kiến | Giao dịch và lỗi chính |
|---|---|---|---|---|
| GET `/api/students` | `q,classId,gradeLevel,classStatus,termId,page,pageSize` → danh sách mã, tên, lớp, ngữ cảnh học tập phù hợp | A toàn trường. T giới hạn roster theo phân công hoặc chủ nhiệm, lọc trước phân trang. | Students / Student, Class, Assignment | —. 422 kỳ/bộ lọc sai. |
| GET `/api/students/:id` | ID → hồ sơ và lớp | A toàn trường. T chỉ trường dữ liệu cần thiết theo quan hệ phụ trách; S chỉ bản thân. | Students / Student, Class, Assignment | —. 404 phạm vi/ID. |
| POST `/api/students` | `name,gender,birth,address,email` → 201 hồ sơ chưa xếp lớp | A. Kiểm tra kiểu, độ dài, giới tính, email, tuổi theo quy định, trùng nhân thân theo quyết định được duyệt. | Students / Student, Policy | Đọc chính sách + tạo. 409 trùng, 422 tuổi/dữ liệu. |
| PATCH `/api/students/:id` | Các trường hồ sơ cho phép và version → hồ sơ cập nhật | A. Loại `classId` khỏi payload. Kiểm tra tuổi khi đổi ngày sinh, bảo toàn liên kết tài khoản. | Students / Student, Policy, Account | Giao dịch cập nhật có kiểm tra version và email liên kết nếu áp dụng. 404, 409, 422. |
| GET `/api/classes`, GET `/api/classes/:id` | Query `q,gradeLevel,termId,homeroomStatus` hoặc ID → lớp, khối, sĩ số, chủ nhiệm và bộ môn theo kỳ | A toàn trường. T theo phạm vi phụ trách. S chỉ lớp hiện tại, DTO không chứa roster hay email người khác. | Classes / Class, Student, Assignment, Teacher | —. 404 ngoài scope, 422 kỳ sai. |
| POST `/api/classes`, PATCH `/api/classes/:id` | `name,gradeLevelId,status`, version khi sửa → lớp | A. Tên đúng độ dài, khối/trạng thái hợp lệ. Bảo toàn roster và FK khi đổi thuộc tính. | Classes / Class, GradeLevel | Ghi có UNIQUE/version. 409 tên trùng, 422 dữ liệu. |
| POST `/api/classes/:id/roster` | `studentIds[]` → lớp và danh sách ID đã xếp | A. Mảng không rỗng, không trùng, học sinh chưa xếp, lớp và sĩ số hợp lệ. | Enrollment / Class, Student, Policy | Khóa lớp, chính sách, hồ sơ. 404 tham chiếu, 409 roster đổi/vượt sĩ số. |
| DELETE `/api/classes/:id` | `version` → 204 | A. Lớp không còn học sinh và chưa có trong báo cáo đã lưu. | Classes / Class, Enrollment, Report | Xóa lớp cùng phân công và bảng điểm trống. 409 version, 422 lớp đang được dùng. |
| PUT `/api/students/:id/leave` | `version`, `leave{date,reason,note?}` hoặc `null` khi đi học lại → hồ sơ | A. Ngày không sau hôm nay, lý do Nghỉ học, Chuyển trường hoặc Buộc thôi học, ghi chú tối đa 200 ký tự, phải sau ngày chốt của các kỳ đã chốt. Đi học lại cần lớp cũ còn chỗ. | Students / Student, Account | Ghi trạng thái và khóa tài khoản trong một giao dịch. 409 version, 422 vi phạm. |
| POST `/api/students/:id/transfer` | `classId` → các kỳ đã đổi lớp | A. Kỳ chưa chốt và chưa kết thúc, lớp còn chỗ, cùng khối nếu đã có điểm. | Enrollment / Class, Student, Grade | Khóa hai lớp, chuyển điểm sang bảng điểm lớp mới trong một giao dịch. 422 vi phạm. |
| POST `/api/school-years` | `start,firstEnd,secondStart,end,copyClasses` → năm học | A. Chỉ tạo năm liền sau năm mới nhất. | SchoolYear / Term, Subject, Class | Tạo năm, 2 kỳ, môn đang áp dụng và lớp trong một giao dịch. 422 ngày sai. |
| GET `/api/promotion`, POST `/api/promotion` | `yearId` → kết quả xét lên lớp; `placements[{studentId,classId}]` → phân lớp năm sau | A. Đạt mọi kỳ đã học thì lên lớp, có kỳ chưa đạt thì ở lại, thiếu điểm thì chưa xét; cả năm đã chốt mà thiếu điểm thì ở lại. Khối của lớp phải đúng kết quả xét. | SchoolYear / Grade, Enrollment, Class | Lưu tất cả hoặc không lưu. 422 sai khối, vượt sĩ số. |
| POST `/api/terms/:id/close`, POST `/api/terms/:id/reopen` | ID học kỳ → `id,closed` | A. Chốt học kỳ I trước học kỳ II. Mở lại theo thứ tự ngược, khi chưa phân lớp năm sau và chưa xác nhận tốt nghiệp. | SchoolYear / Term, Policy | Giao dịch độc quyền, giữ ngưỡng và phiên bản quy định. 409 trạng thái đã đổi, 422 vi phạm. |
| POST `/api/promotion/graduates` | `yearId,studentIds[]` → số học sinh và ngày xác nhận | A. Cả năm đã chốt, học sinh hoàn thành lớp 12, chưa nghỉ. | SchoolYear / Student, Account | Lưu tất cả hoặc không lưu, khóa tài khoản. 422 vi phạm. |
| DELETE `/api/students/:id/graduation` | `version` → hồ sơ | A. Hủy khi ghi nhầm, tài khoản do Admin tự mở. | SchoolYear / Student | 409 version hoặc chưa tốt nghiệp. |
| POST `/api/teachers/:id/permissions` | `type,classId,termId,subjectIds?` → các quyền bổ sung của giáo viên trong năm. `type` là `editGrades`, `viewGrades` (cần `subjectIds`) hoặc `viewClass` (không nhận `subjectIds`) | A. Giáo viên còn hoạt động, kỳ chưa chốt, môn đang áp dụng. | Teacher Permissions / Teacher, Class, Subject | Khóa lớp và kỳ. Đã có quyền trên cùng môn thì đổi loại. Có nhật ký. 404, 422. |
| DELETE `/api/teacher-permissions/:id` | ID → 204 | A. | Teacher Permissions | Hiệu lực ngay, giữ điểm đã nhập. 404 quyền đã thu hồi. |
| GET `/api/teachers`, GET `/api/teachers/:id` | `q,page,pageSize` hoặc ID → hồ sơ giáo viên | A danh sách/chi tiết, T đọc chi tiết bản thân. Tên giáo viên của lớp dùng DTO lớp. | Teachers / Teacher, Account | —. 404 bản ghi ngoài scope. |
| POST `/api/teachers`, PATCH `/api/teachers/:id` | `name,email`, version khi sửa → hồ sơ giáo viên | A. Tên/email hợp lệ và duy nhất theo chính sách, kiểm tra email tài khoản nếu liên kết. | Teachers / Teacher, Account | Giao dịch có UNIQUE/version. 409 trùng/xung đột, 422 sai dữ liệu. |
| GET `/api/catalogs` | `termId?` → khối, kỳ, môn áp dụng và metadata cần thiết | A có thể xem cả trạng thái; T nhận môn trong scope cần thiết; S nhận danh mục áp dụng cho kết quả của mình. | Catalogs / GradeLevel, Term, Subject, Assignment | —. 422 kỳ sai. |
| POST `/api/subjects`, PATCH `/api/subjects/:id` | `name,status`, version khi sửa → môn | A. Tên duy nhất, miền trạng thái. Ngừng áp dụng giữ điểm/phân công lịch sử. | Subjects / Subject | Ghi có UNIQUE/version. 409 trùng, 422 trạng thái. |
| DELETE `/api/subjects/:id` | `version` → 204 | A. Môn chưa có điểm, chưa có báo cáo và không thuộc kỳ đã chốt. | Subjects / Subject, Term, Grade | Xóa môn cùng phân công. 409 version, 422 môn đang được dùng. |
| GET `/api/assignments` | `termId,classId,subjectId,teacherId,type,status` → các slot/chủ nhiệm được phép | A toàn trường. T theo hồ sơ gắn phiên, không truy vấn để chọn giáo viên khác. S đọc tên qua DTO lớp. | Assignments / Assignment, Class, Subject, Teacher, Term | —. 422 ngữ cảnh không hợp lệ. |
| PUT `/api/classes/:id/homeroom` | `teacherId|null,version`, ngữ cảnh hiệu lực nếu đã chốt → chủ nhiệm | A. FK hợp lệ và một lớp/mỗi chủ nhiệm trong phạm vi hiệu lực. NULL bỏ phân công. | Assignments / HomeroomAssignment, Class, Teacher | Khóa scope và thực thi UNIQUE. 404 tham chiếu, 409 xung đột. |
| PUT `/api/classes/:id/teaching-assignment` | `subjectId,termId,teacherId|null,version` → slot | A. Slot hợp lệ, môn đang áp dụng khi gán. NULL bỏ phân công. | Assignments / TeachingAssignment, Class, Teacher, Subject, Term | Khóa slot, phối hợp với giao dịch điểm. 404, 409, 422. |

## Điểm, tổng quan và báo cáo

| Method / endpoint | Request → response | Validation, role và scope | Service / repositories dự kiến | Giao dịch và lỗi chính |
|---|---|---|---|---|
| GET `/api/gradebooks` | `classId?,termId,subjectId?,gradeLevel?,status?,q?` → slot, tiến độ và khả năng sửa | A toàn trường. T gồm slot giảng dạy và lớp chủ nhiệm được xem. | Gradebooks / Gradebook, Student, Assignment, Subject, Term | —. 422 kỳ/bộ lọc sai. |
| GET `/api/classes/:id/gradebook` | `subjectId,termId` → roster, điểm nguồn, TB, version | A. T đọc đúng slot hoặc lớp chủ nhiệm. Bảng chưa có dòng điểm trả roster với điểm NULL. | Gradebooks / Gradebook, Student, Assignment, Subject, Term | —. 404 ngoài scope, 422 ngữ cảnh. |
| PATCH `/api/classes/:id/gradebook` | `subjectId,termId,version,entries[{studentId,scores}]` → lô đã lưu, TB và version mới | A hoặc T có phân công giảng dạy đúng slot. Không cấp quyền ghi chỉ vì chủ nhiệm. 0–10, NULL tường minh, kiểm tra scale và roster, không trùng học sinh. | Gradebooks / Gradebook, Student, TeachingAssignment, Subject, Term | Đọc lại quyền và roster, khóa/kiểm tra version, ghi đầu và chi tiết nguyên tử. 403 mất quyền, 409 cạnh tranh, 422 dữ liệu. |
| GET `/api/students/:id/results` | `termId` → từng môn, điểm nguồn, TB môn, trạng thái và tổng hợp kỳ nếu được phép | A toàn trường. T bộ môn chỉ xem môn trong slot; T chủ nhiệm xem tổng hợp của lớp mình. S chỉ bản thân. | Results / Student, Gradebook, Subject, Policy, Assignment | Đọc nhất quán. 404 ngoài scope, 422 kỳ sai. |
| GET `/api/dashboard` | `termId,gradeLevel?` → KPI, tiến độ, báo cáo liên quan theo role | A số liệu toàn trường/khối. T phạm vi phụ trách. S lớp, kết quả mình, lớp hiện tại (`currentClass`) và kết quả cả năm của năm đang xem (`yearResult`). Mọi tổng số tính sau lọc quyền. | Dashboard / Class, Student, Teacher, Subject, Gradebook, Assignment, Report, Policy | Đọc nhất quán. 422 bộ lọc sai. |
| POST `/api/reports/preview` | `type,termId,subjectId?,gradeLevelId?,classId?` → kết quả hiện hành và mã xem trước tạm khi đủ quyền lưu | A. T chỉ tổng kết môn trong phạm vi hoặc kỳ cho lớp chủ nhiệm. `subjectId` bắt buộc với tổng kết môn. S ngoài phạm vi. | Reports / Report, Gradebook, Assignment, Student, Policy, Subject | Đọc nhất quán. 404 ngoài scope, 422 sai điều kiện. T không nhận quyền tạo snapshot. |
| POST `/api/reports` | `previewId`, idempotency key → 201 bản lưu bất biến | A. Preview thuộc actor, còn hạn, loại hợp lệ. Không tiếp nhận số liệu do client tự tính. | Reports / Report, Gradebook, Policy | Chèn đầu + chi tiết nguyên tử. 409 xung đột/preview lỗi thời theo chính sách đã chốt, 422 preview không hợp lệ. |
| GET `/api/reports`, GET `/api/reports/:type/:id` | Lọc `type,termId,subjectId,date,page,pageSize` hoặc loại + ID → metadata/bản lưu | A. T chỉ dòng snapshot trong scope, danh sách loại bản không có dòng được phép. ID theo loại để phân biệt hai dãy PK SQL. | Reports / Report, Assignment | —. 404 ngoài scope, 422 bộ lọc sai. |
| GET `/api/reports/:type/:id/pdf`, POST `/api/reports/preview/pdf` | Loại + ID lưu, hoặc mã xem trước/điều kiện preview → `application/pdf` | A/T theo cùng điều kiện đọc. Kiểm tra scope lúc xuất, dùng snapshot đã lưu cho lịch sử. Tổng số/metadata trong bản xuất giới hạn theo dòng được phép. | Reports / Report, Assignment, Gradebook, Policy | Không ghi báo cáo. 403 mất quyền xuất, 404 bản lưu ngoài scope, 422 preview không hợp lệ. |

In có thể dùng cùng DTO phạm vi cho HTML. Chốt ở 12.4 xem cần giữ cả hai API PDF hay có thể dùng renderer frontend từ DTO đã lọc. Một tính năng chỉ có một nguồn quy tắc tính toán và phân quyền.

## Quy định, tài khoản và hạ tầng

| Method / endpoint | Request → response | Validation, role và scope | Service / repositories dự kiến | Giao dịch và lỗi chính |
|---|---|---|---|---|
| GET `/api/regulations`, PUT `/api/regulations` | GET → chính sách hiện hành. PUT `minAge,maxAge,capacity,minScore,maxScore,subjectPass,semesterPass,scoreTypes[{code,columns,weight}],version` → chính sách mới | A. Tuổi và sĩ số nguyên dương, khoảng tuổi đúng, ngưỡng 0–10. T/S nhận kết quả đã tính qua API nghiệp vụ. | Policy / Policy | PUT khóa singleton, kiểm tra version, giữ các snapshot/roster. 409 version/cấu hình bất thường, 422 quy định sai. |
| GET `/api/accounts`, GET `/api/accounts/:id` | `q,role,status,page,pageSize` hoặc ID → metadata, hồ sơ liên kết | A. Không trả hash, token hoặc dữ liệu phiên. T/S chỉ metadata bản thân qua `/auth/me`. | Accounts / Account, Student, Teacher | —. 404 ID, 422 bộ lọc. |
| POST `/api/accounts`, PATCH `/api/accounts/:id` | `username,role,profileId?`, tên/email nếu cần, version khi sửa → metadata và liên kết | A. Username/email theo chuẩn duy nhất đã chốt, hồ sơ đúng loại và còn hợp lệ. Bảo vệ Admin cuối khi đổi role. | Accounts / Account, Student, Teacher, Session ở Phase 13 | Khóa liên kết và invariant Admin, kiểm tra UNIQUE, thu hồi phiên theo trạng thái sau commit. 404, 409, 422. |
| POST `/api/accounts/:id/password` | `version,unlock?` → `username,password,locked` | A. Không áp dụng cho tài khoản đang đăng nhập. Học sinh đã nghỉ thì không mở khóa được. | Accounts / Account | Máy chủ sinh mật khẩu, chỉ trả về một lần, lưu hash. Các phiên cũ của tài khoản hết hiệu lực. 404, 409 version, 422. |
| PUT `/api/accounts/:id/status` | `locked,version` → trạng thái mới | A. Chặn khóa Admin hoạt động cuối cùng, bảo toàn hồ sơ nghiệp vụ. | Accounts / Account, Session ở Phase 13 | Serialize khóa/hạ quyền và thu hồi phiên. 404, 409 invariant/version. |
| GET `/api/health`, GET `/api/ready` | Không payload → liveness hoặc trạng thái sẵn sàng | Probe hạ tầng, không tiết lộ DSN hay lỗi chi tiết. `/health` hiện đã có. | Health / pool | —. 503 khi DB chưa sẵn sàng ở `/ready`. |

## Phase 13 — Điểm tích hợp xác thực và phân quyền

| Method / endpoint dự kiến | Request → response | Validation, role và scope | Service / repositories | Giao dịch và lỗi chính |
|---|---|---|---|---|
| POST `/api/auth/login` | Credentials → phiên và danh tính tối thiểu | Kiểm tra mật khẩu, trạng thái tài khoản và liên kết. Rate limit, lỗi đồng nhất. | Auth / Account, Session | Tạo phiên hợp lệ. 401 không hợp lệ, 429 quá tần suất. |
| GET `/api/auth/me` | Phiên hiện tại → ID tài khoản, role, mã hồ sơ liên kết, metadata của bản thân | A/T/S có phiên còn hiệu lực. Phạm vi dữ liệu tiếp tục được xác minh ở service nghiệp vụ. | Auth / Account, Session, Student, Teacher | —. 401 phiên không còn hiệu lực. |
| POST `/api/auth/logout` | Phiên hiện tại → 204 | A/T/S. Thu hồi phiên đang dùng. | Auth / Session | Ghi thu hồi theo cơ chế phiên đã chốt. 401 khi thiếu phiên theo contract cuối. |

- Hàm xác thực tạo actor từ danh tính server, kiểm tra tài khoản đang hoạt động và role/link còn hợp lệ. DAL/service lọc bản ghi ở nguồn, kể cả direct ID, batch, báo cáo, PDF và số đếm. Bỏ selector hồ sơ dev ở production.
- Xác thực tài khoản đang hoạt động và nguồn liên kết khi vào API. Kiểm tra lại slot phân công khi lưu điểm trong giao dịch. Đọc của chủ nhiệm chỉ theo lớp. Student self-access dựa trên liên kết, không dựa vào `studentId` do client chọn.
- Thu hồi hoặc vô hiệu hóa phiên khi khóa tài khoản, đổi vai trò/liên kết, đổi hoặc đặt lại mật khẩu và đăng xuất theo chính sách. Cơ chế cấp thông tin xác thực nội bộ, reset, phiên dài hạn và refresh chốt trong Phase 13. Không có đăng ký công khai.
- Lưu mật khẩu dưới dạng hash bằng thư viện phù hợp, bảo vệ thông tin xác thực và khóa bí mật, giới hạn thử đăng nhập. Nếu dùng cookie, chốt thuộc tính an toàn và bảo vệ CSRF phù hợp. DTO, log và báo cáo không chứa hash/token.
- Phase 12 chỉ thử API nghiệp vụ trong môi trường kiểm soát. Điều kiện production gồm xác thực thật, authorization tại resource, kiểm thử thu hồi phiên và chống truy cập chéo.

## Phase 12.3 — Hợp đồng BUS đã triển khai

Điểm vào nội bộ là `createBusinessServices(pool)` trong `server/services/index.js`. Đối số đầu tiên của mỗi thao tác là actor do server tạo bằng `trustedActor`. Adapter ở Phase 12.4 phải lấy actor từ một nguồn danh tính tin cậy, không chuyển role hoặc mã hồ sơ từ payload thành actor. BUS xác minh lại tài khoản, vai trò, liên kết hồ sơ và trạng thái. Các endpoint ở trên vẫn là hợp đồng dự kiến.

| Nhóm và thao tác | Đầu vào và kết quả | Quyền, DAL và giao dịch |
|---|---|---|
| `students.admit`, `update`, `search`, `profile`, `history`, `classView`, `enroll` | Hồ sơ `name,birth,gender,address,email`, mã học sinh và version khi sửa. Tra cứu phân trang theo tên, mã, lớp hoặc kỳ. Xếp lớp nhận mã lớp, kỳ và danh sách mã học sinh. | Admin ghi. Teacher đọc lớp/hồ sơ theo phân công. Student xem hồ sơ, lịch sử và lớp của mình. `academic` và `audit`. Khóa khi kiểm tra trùng, sức chứa và xếp lớp theo kỳ. |
| `administration.teacher`, `saveTeacher`, `saveSubject`, `assign`, `assignments` | Hồ sơ, danh mục có version khi sửa. Phân công nhận `type,classId,termId,teacherId` và `subjectId` cho giảng dạy. Kết quả gồm hồ sơ hoặc slot đã lưu. | Admin ghi. Teacher chỉ đọc hồ sơ mình và phân công trong scope. `administration`, `academic`, `audit`. Khóa ngữ cảnh lớp/kỳ, slot và giáo viên khi phân công. |
| `grades.gradebook`, `save`, `studentResults` | Lớp–môn–kỳ trả roster và version. Lưu nhận version và `grades[]` gồm `studentId,scores`. Kết quả học tập đọc theo học sinh và kỳ. | Admin ghi. Teacher chỉ ghi slot được giao, chủ nhiệm đọc lớp phụ trách. Student đọc của mình. `academic`, `administration`, `audit`. Kiểm tra roster, khóa và kiểm tra version trước khi lưu cả lô. |
| `administration.regulations`, `updateRegulations` | `minAge,maxAge,capacity,minScore,maxScore,subjectPass,semesterPass,scoreTypes[{code,columns,weight}],version` → chính sách hiện hành. | Admin. `administration` và `audit`. Khóa singleton, kiểm tra version, ghi audit cùng giao dịch. |
| `reports.preview`, `listSnapshots`, `readSnapshot`, `createSnapshot` | `type,termId,classId?,subjectId?`, ID snapshot khi đọc, `key` khi tạo, phân trang khi liệt kê. Preview trả nhãn dữ liệu tạm và chi tiết tính. | Admin và Teacher đọc trong scope. Teacher xem tổng kết kỳ theo lớp chủ nhiệm. `reports`, `academic`, `administration`. Preview nhất quán. Lưu có idempotency, head–detail–audit cùng giao dịch. Việc tạo mới chỉ bật trong fixture `tssis_test`. |
| `accounts.find`, `createLocked`, `deactivate` | Username, role và ID hồ sơ phù hợp. Khóa theo ID và version. Trả metadata tài khoản. | Admin. `administration`, `academic`, `audit`. Khóa invariant Admin cuối và kiểm tra liên kết. Tài khoản mới bị khóa, không nhận mật khẩu hoặc token. |

- Lỗi BUS gồm `INVALID_INPUT`, `NOT_FOUND`, `RULE_VIOLATION`, `DUPLICATE`, `CONFLICT`, `FORBIDDEN`, `INVALID_CONTEXT`, `DATABASE_FAILURE` và `PENDING_APPROVAL`. Phase 12.4 sẽ ánh xạ sang HTTP và định nghĩa DTO công khai.
- Điểm nhập nhận chuỗi thập phân chuẩn tối đa hai chữ số lẻ hoặc `null`. Điểm 0 được giữ riêng. Điểm trung bình dùng phân số chính xác. Kết quả thiếu dữ liệu chưa đủ điều kiện tổng hợp. Xét đạt theo TB đã làm tròn 2 chữ số và lớp rỗng có tỷ lệ `null`.
- Chờ duyệt phân loại chính thức, danh mục môn chính thức, thay/gỡ phân công theo ngày hiệu lực. Vòng đời mật khẩu, kích hoạt, đổi vai trò/liên kết và thu hồi phiên thuộc công việc xác thực tiếp theo.
- Kiểm thử tích hợp chạy qua MySQL biệt lập bằng `npm.cmd test --prefix server` với biến môi trường test đã nạp. Ca hai Admin khóa đồng thời cần `TS_BUS_EMPTY_ACCOUNTS_TEST=1` và bảng tài khoản trống trên instance test mới. SQL migration hiện có giữ nguyên byte, `.gitattributes` quy định checkout LF cho các migration.

## Hợp đồng đã triển khai cho Giáo viên và service điểm chung (W14–W17)

| Endpoint | Request → response | Quyền | Ghi chú |
|---|---|---|---|
| GET `/api/teacher/workspace` | Không có tham số → `teacher, account, year, currentTermId, policy, terms[]`. Mỗi kỳ có `classes, students, subjects, teaching, gradebooks, grades, reports` | T | Danh tính lấy từ phiên. Điểm chỉ gồm môn được dạy và mọi môn của lớp chủ nhiệm. Kỳ đã chốt trả `closed: true` và danh sách rỗng |
| GET `/api/classes/:id/gradebook` | `termId, subjectId` → `version, rows[]` | A, T theo phân công hoặc chủ nhiệm | `average` là phân số `{ numerator, denominator }`, `null` khi thiếu điểm |
| PATCH `/api/classes/:id/gradebook` | `termId, subjectId, version, entries[{ studentId, scores }]` → `gradebookId, version` | A, T chỉ slot được phân công giảng dạy | `scores` gồm các mảng điểm theo loại `15PHUT`, `1TIET`, `CUOIKY`, mỗi mảng đúng số cột của học kỳ; loại không gửi thì giữ điểm cũ. Điểm là chuỗi thập phân trong khoảng điểm tối thiểu và tối đa, tối đa 2 chữ số lẻ, hoặc `null`. `version: 0` khi chưa có bảng điểm. 400 điểm sai, 403 mất phân công, 409 lệch version, 422 học sinh ngoài lớp hoặc kỳ đã chốt. Sai một dòng thì không lưu dòng nào |

Công thức dùng chung nằm ở `server/services/results.js`: `subjectAverage` = tổng (điểm × hệ số) / tổng hệ số của mọi cột theo quy định của học kỳ, còn cột trống thì `null`, `semesterAverage` = trung bình cộng các môn có `TinhVaoTongKet = 1`, thiếu một môn thì `null`. Admin, Giáo viên và Học sinh đều gọi hai hàm này, không viết lại công thức.
