# Phạm vi nghiệp vụ TS SIS

Phase 08.0 ghi nhận quyết định đã duyệt cho đề tài **Quản lý học sinh**. Trạng thái phê duyệt xác định phạm vi triển khai tương lai.

## Nghiệp vụ gốc trong báo cáo

| Yêu cầu | Biểu mẫu | Phạm vi giữ nguyên |
|---|---|---|
| YC1 – Tiếp nhận học sinh | BM1 | Nhập, kiểm tra độ tuổi và lưu hồ sơ. Hỗ trợ in hoặc lưu PDF |
| YC2 – Lập danh sách lớp | BM2 | Chọn lớp, xếp học sinh, kiểm tra sĩ số tối đa và lưu. In nằm ngoài phạm vi |
| YC3 – Tra cứu học sinh | BM3 | Tra theo họ tên hoặc lớp. Hiện họ tên, lớp, điểm trung bình học kỳ I và II và trạng thái chưa đủ điểm |
| YC4 – Nhận bảng điểm môn | BM4 | Chọn lớp, môn và học kỳ. Nhập điểm 15 phút, điểm 1 tiết và điểm cuối kỳ theo số cột của quy định, trong khoảng điểm tối thiểu và tối đa. Học kỳ đã chốt hiển thị số cột tại lúc chốt. Điểm chưa nhập giữ trạng thái trống |
| YC5 – Lập báo cáo tổng kết | BM5.1, BM5.2 | Tổng kết môn và học kỳ. Lưu, xem lại, in hoặc lưu PDF. Lập mới giữ nguyên các bản đã lưu |
| YC6 – Thay đổi quy định | Quy định hiện hành | Tuổi, sĩ số và lớp học, môn học, điểm tối thiểu và tối đa, số cột và hệ số từng loại điểm, điểm đạt môn và điểm đạt học kỳ |

Trung bình môn bằng tổng (điểm × hệ số) chia tổng hệ số của mọi cột, chỉ tính khi đủ điểm. Mặc định mỗi loại một cột, hệ số 1, 2, 3. Học kỳ đã chốt giữ số cột và hệ số tại lúc chốt. Báo cáo đã lưu giữ nguyên dữ liệu tại thời điểm lập.

**Phạm vi sản phẩm từ Phase 10.2.** Dòng YC3 ở trên ghi lại nội dung báo cáo đồ án. Sản phẩm bỏ màn hình và biểu mẫu BM3 độc lập. Tìm theo mã, họ tên và lớp được gộp vào Hồ sơ học sinh. Kết quả học tập xem trong hồ sơ cá nhân, theo học kỳ.

**Quyền sở hữu nghiệp vụ.** Giáo viên quản lý hồ sơ và hai loại phân công. Môn học quản lý tên và trạng thái áp dụng. Bảng điểm quản lý bộ điểm theo lớp, môn và học kỳ. Báo cáo lưu bản chụp của BM5.1/BM5.2 và đọc lại bản chụp khi xem lịch sử. Bản demo sử dụng cấu hình hiện hành cho hai ngưỡng đạt. Tích hợp backend cần kiểm tra quyền theo phân công, xác thực tham chiếu và tính toàn vẹn khi lưu điểm theo lô hoặc lưu báo cáo.

## Mở rộng đã duyệt

- Quản lý giáo viên, phân công giảng dạy và phân công chủ nhiệm.
- Quản lý tài khoản ba vai trò. Admin cấp tài khoản trong nghiệp vụ tương lai. Đăng ký công khai nằm ngoài phạm vi.
- Ba Dashboard riêng theo vai trò.
- Học sinh xem hồ sơ và kết quả học tập cá nhân.

Thông báo, thời khóa biểu, điểm danh, lịch thi, học phí, LMS, giao và nộp bài tập, dạy học trực tuyến nằm ngoài phạm vi hiện tại.

## Báo cáo đồ án và quyết định kỹ thuật

- **Bảng 2.7** cần đối chiếu cách gọi vai trò với ADMIN, TEACHER, STUDENT, ghi quyền theo vai trò và phạm vi dữ liệu. Đánh dấu riêng các mở rộng đã duyệt.
- **Chương 4** cần phản ánh ba Dashboard, điều hướng theo vai trò, kiểm tra quyền ở backend và thiết kế bổ sung cho tài khoản, giáo viên và phân công. Khi cập nhật báo cáo, giữ nguyên đặc tả nghiệp vụ gốc và các BM đã chốt.
- Cần phân tích thiết kế cho `TAIKHOAN`, `GIAOVIEN`, `PHANCONGGIANGDAY` và `PHANCONGCHUNHIEM` trước khi triển khai backend. Cấu trúc bảng, quan hệ, ràng buộc và hợp đồng API chưa được quyết định trong phase này.

Xem [ma trận quyền](ROLE_PERMISSION_MATRIX.md), [cấu trúc điều hướng](NAVIGATION_STRUCTURE.md) và [trạng thái màn hình](SCREEN_SPECIFICATION.md).
