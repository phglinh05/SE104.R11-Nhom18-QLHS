# TS SIS — Danh mục hợp đồng API đề xuất

Phase 12.1 Review. Endpoint, model và tên service/repository dưới đây là đề xuất để review. Backend hiện đã có `GET /api/health`. Phạm vi phân quyền lấy từ [ma trận quyền](design/ROLE_PERMISSION_MATRIX.md) và [audit tích hợp](design/FRONTEND_INTEGRATION_AUDIT.md). Chi tiết cột SQL, quyết định dữ liệu và giao dịch xem [Database & Backend Audit](DATABASE_BACKEND_AUDIT.md).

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
| GET `/api/teachers`, GET `/api/teachers/:id` | `q,page,pageSize` hoặc ID → hồ sơ giáo viên | A danh sách/chi tiết, T đọc chi tiết bản thân. Tên giáo viên của lớp dùng DTO lớp. | Teachers / Teacher, Account | —. 404 bản ghi ngoài scope. |
| POST `/api/teachers`, PATCH `/api/teachers/:id` | `name,email`, version khi sửa → hồ sơ giáo viên | A. Tên/email hợp lệ và duy nhất theo chính sách, kiểm tra email tài khoản nếu liên kết. | Teachers / Teacher, Account | Giao dịch có UNIQUE/version. 409 trùng/xung đột, 422 sai dữ liệu. |
| GET `/api/catalogs` | `termId?` → khối, kỳ, môn áp dụng và metadata cần thiết | A có thể xem cả trạng thái; T nhận môn trong scope cần thiết; S nhận danh mục áp dụng cho kết quả của mình. | Catalogs / GradeLevel, Term, Subject, Assignment | —. 422 kỳ sai. |
| POST `/api/subjects`, PATCH `/api/subjects/:id` | `name,status`, version khi sửa → môn | A. Tên duy nhất, miền trạng thái. Ngừng áp dụng giữ điểm/phân công lịch sử. | Subjects / Subject | Ghi có UNIQUE/version. 409 trùng, 422 trạng thái. |
| GET `/api/assignments` | `termId,classId,subjectId,teacherId,type,status` → các slot/chủ nhiệm được phép | A toàn trường. T theo hồ sơ gắn phiên, không truy vấn để chọn giáo viên khác. S đọc tên qua DTO lớp. | Assignments / Assignment, Class, Subject, Teacher, Term | —. 422 ngữ cảnh không hợp lệ. |
| PUT `/api/classes/:id/homeroom` | `teacherId|null,version`, ngữ cảnh hiệu lực nếu đã chốt → chủ nhiệm | A. FK hợp lệ và một lớp/mỗi chủ nhiệm trong phạm vi hiệu lực. NULL bỏ phân công. | Assignments / HomeroomAssignment, Class, Teacher | Khóa scope và thực thi UNIQUE. 404 tham chiếu, 409 xung đột. |
| PUT `/api/classes/:id/teaching-assignment` | `subjectId,termId,teacherId|null,version` → slot | A. Slot hợp lệ, môn đang áp dụng khi gán. NULL bỏ phân công. | Assignments / TeachingAssignment, Class, Teacher, Subject, Term | Khóa slot, phối hợp với giao dịch điểm. 404, 409, 422. |

## Điểm, tổng quan và báo cáo

| Method / endpoint | Request → response | Validation, role và scope | Service / repositories dự kiến | Giao dịch và lỗi chính |
|---|---|---|---|---|
| GET `/api/gradebooks` | `classId?,termId,subjectId?,gradeLevel?,status?,q?` → slot, tiến độ và khả năng sửa | A toàn trường. T gồm slot giảng dạy và lớp chủ nhiệm được xem. | Gradebooks / Gradebook, Student, Assignment, Subject, Term | —. 422 kỳ/bộ lọc sai. |
| GET `/api/classes/:id/gradebook` | `subjectId,termId` → roster, điểm nguồn, TB, version | A. T đọc đúng slot hoặc lớp chủ nhiệm. Bảng chưa có dòng điểm trả roster với điểm NULL. | Gradebooks / Gradebook, Student, Assignment, Subject, Term | —. 404 ngoài scope, 422 ngữ cảnh. |
| PATCH `/api/classes/:id/gradebook` | `subjectId,termId,version,entries[{studentId,shortScore,periodScore}]` → lô đã lưu, TB và version mới | A hoặc T có phân công giảng dạy đúng slot. Không cấp quyền ghi chỉ vì chủ nhiệm. 0–10, NULL tường minh, kiểm tra scale và roster, không trùng học sinh. | Gradebooks / Gradebook, Student, TeachingAssignment, Subject, Term | Đọc lại quyền và roster, khóa/kiểm tra version, ghi đầu và chi tiết nguyên tử. 403 mất quyền, 409 cạnh tranh, 422 dữ liệu. |
| GET `/api/students/:id/results` | `termId` → từng môn, điểm nguồn, TB môn, trạng thái và tổng hợp kỳ nếu được phép | A toàn trường. T bộ môn chỉ xem môn trong slot; T chủ nhiệm xem tổng hợp của lớp mình. S chỉ bản thân. | Results / Student, Gradebook, Subject, Policy, Assignment | Đọc nhất quán. 404 ngoài scope, 422 kỳ sai. |
| GET `/api/dashboard` | `termId,gradeLevel?` → KPI, tiến độ, báo cáo liên quan theo role | A số liệu toàn trường/khối. T phạm vi phụ trách. S lớp và kết quả mình. Mọi tổng số tính sau lọc quyền. | Dashboard / Class, Student, Teacher, Subject, Gradebook, Assignment, Report, Policy | Đọc nhất quán. 422 bộ lọc sai. |
| POST `/api/reports/preview` | `type,termId,subjectId?,gradeLevelId?,classId?` → kết quả hiện hành và mã xem trước tạm khi đủ quyền lưu | A. T chỉ tổng kết môn trong phạm vi hoặc kỳ cho lớp chủ nhiệm. `subjectId` bắt buộc với tổng kết môn. S ngoài phạm vi. | Reports / Report, Gradebook, Assignment, Student, Policy, Subject | Đọc nhất quán. 404 ngoài scope, 422 sai điều kiện. T không nhận quyền tạo snapshot. |
| POST `/api/reports` | `previewId`, idempotency key → 201 bản lưu bất biến | A. Preview thuộc actor, còn hạn, loại hợp lệ. Không tiếp nhận số liệu do client tự tính. | Reports / Report, Gradebook, Policy | Chèn đầu + chi tiết nguyên tử. 409 xung đột/preview lỗi thời theo chính sách đã chốt, 422 preview không hợp lệ. |
| GET `/api/reports`, GET `/api/reports/:type/:id` | Lọc `type,termId,subjectId,date,page,pageSize` hoặc loại + ID → metadata/bản lưu | A. T chỉ dòng snapshot trong scope, danh sách loại bản không có dòng được phép. ID theo loại để phân biệt hai dãy PK SQL. | Reports / Report, Assignment | —. 404 ngoài scope, 422 bộ lọc sai. |
| GET `/api/reports/:type/:id/pdf`, POST `/api/reports/preview/pdf` | Loại + ID lưu, hoặc mã xem trước/điều kiện preview → `application/pdf` | A/T theo cùng điều kiện đọc. Kiểm tra scope lúc xuất, dùng snapshot đã lưu cho lịch sử. Tổng số/metadata trong bản xuất giới hạn theo dòng được phép. | Reports / Report, Assignment, Gradebook, Policy | Không ghi báo cáo. 403 mất quyền xuất, 404 bản lưu ngoài scope, 422 preview không hợp lệ. |

In có thể dùng cùng DTO phạm vi cho HTML. Chốt ở 12.4 xem cần giữ cả hai API PDF hay có thể dùng renderer frontend từ DTO đã lọc. Một tính năng chỉ có một nguồn quy tắc tính toán và phân quyền.

## Quy định, tài khoản và hạ tầng

| Method / endpoint | Request → response | Validation, role và scope | Service / repositories dự kiến | Giao dịch và lỗi chính |
|---|---|---|---|---|
| GET `/api/regulations`, PUT `/api/regulations` | GET → chính sách hiện hành. PUT `minAge,maxAge,capacity,subjectPass,semesterPass,version` → chính sách mới | A. Tuổi và sĩ số nguyên dương, khoảng tuổi đúng, ngưỡng 0–10. T/S nhận kết quả đã tính qua API nghiệp vụ. | Policy / Policy | PUT khóa singleton, kiểm tra version, giữ các snapshot/roster. 409 version/cấu hình bất thường, 422 quy định sai. |
| GET `/api/accounts`, GET `/api/accounts/:id` | `q,role,status,page,pageSize` hoặc ID → metadata, hồ sơ liên kết | A. Không trả hash, token hoặc dữ liệu phiên. T/S chỉ metadata bản thân qua `/auth/me`. | Accounts / Account, Student, Teacher | —. 404 ID, 422 bộ lọc. |
| POST `/api/accounts`, PATCH `/api/accounts/:id` | `username,role,profileId?`, tên/email nếu cần, version khi sửa → metadata và liên kết | A. Username/email theo chuẩn duy nhất đã chốt, hồ sơ đúng loại và còn hợp lệ. Bảo vệ Admin cuối khi đổi role. | Accounts / Account, Student, Teacher, Session ở Phase 13 | Khóa liên kết và invariant Admin, kiểm tra UNIQUE, thu hồi phiên theo trạng thái sau commit. 404, 409, 422. |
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
