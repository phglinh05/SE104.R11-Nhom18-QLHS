# Design System v3.0

**Untitled UI-inspired × Editorial Minimalism × Academic Heritage.** Admin Dashboard được duyệt là mẫu chuẩn cho khu vực nội bộ. Đối chiếu giao diện công khai trong [UI Guidelines](UI_GUIDELINES.md). Gom nội dung bằng section, đường phân cách và khoảng cách. Chỉ dùng Card cho nội dung độc lập. Giao diện nghiệp vụ dùng màu phẳng, tránh gradient, glassmorphism và hình minh họa trang trí.

**TS SIS** là tên thương hiệu chính thức của đề tài **Quản lý học sinh** tại Trường THPT Tứ Sắc, trường giả định phục vụ đồ án. Tên tiếng Việt là **Hệ thống thông tin học sinh**. Tên tiếng Anh là **Student Information System**. Mô tả chính thức là “Nền tảng quản lý thông tin học sinh, lớp học và kết quả học tập toàn diện.” Các vai trò Admin, Giáo viên và Học sinh dùng chung nhận diện navy – champagne gold. Xem [Asset Manifest](ASSET_MANIFEST.md) cho logo và ảnh trường.

Các token dưới đây được khai báo trong [tokens.css](../../client/src/styles/tokens.css) và áp dụng cho Ant Design qua [theme.js](../../client/src/styles/theme.js) ở những nơi phù hợp. Giá trị triển khai dựa trên quy chuẩn đề xuất của handoff. Quy tắc áp dụng cho từng bố cục nằm trong [UI Guidelines](UI_GUIDELINES.md).

## Màu sắc

| Nhóm | Token | Giá trị | Cách dùng |
|---|---|---|---|
| Thương hiệu | Primary Navy | `#102A46` | Sidebar, nút chính, nhận diện |
| Thương hiệu | Secondary Navy | `#1C4268` | Hover, điều hướng đang chọn |
| Thương hiệu | Champagne Gold | `#D8B56D` | Điểm nhấn nhận diện và vùng chọn |
| Thương hiệu | Light Navy | `#E8EFF6` | Bề mặt phụ |
| Thương hiệu | Ivory | `#FAF9F6` | Bề mặt khu vực công khai |
| Trung tính | Background | `#F5F6F8` | Nền ứng dụng |
| Trung tính | Surface | `#FFFFFF` | Card, form, bảng, modal |
| Trung tính | Border | `#E2E8F0` | Viền, đường phân cách |
| Trung tính | Text Primary | `#0F172A` | Tiêu đề, nội dung chính |
| Trung tính | Text Body | `#334155` | Nội dung |
| Trung tính | Text Secondary | `#64748B` | Thông tin bổ trợ |
| Trung tính | Placeholder | `#94A3B8` | Placeholder và chữ disabled |
| Ngữ nghĩa | Success | `#15803D` | Thành công |
| Ngữ nghĩa | Warning | `#B45309` | Cảnh báo |
| Ngữ nghĩa | Error | `#DC2626` | Lỗi |
| Ngữ nghĩa | Information | `#2563EB` | Thông tin |

Dùng một bảng màu chung. Kiểm tra tương phản trên nền thực tế, đặc biệt với chữ phụ và điểm nhấn. Đi kèm chữ hoặc biểu tượng khi màu biểu thị trạng thái. Landing Page có thể dùng gradient và hình học theo concept. Trang nghiệp vụ ưu tiên màu phẳng.

## Typography

Source Sans 3 variable nội bộ dùng cho ứng dụng ở weight 400, 500, 600 và 700. Noto Serif 700 nội bộ dùng cho chữ TS SIS ở hero và panel ảnh của modal. Xem nguồn và giấy phép trong [Asset Manifest](ASSET_MANIFEST.md).

| Kiểu | Cỡ | Weight |
|---|---|---|
| Landing Display | 64–80px | 700 |
| Page Heading | 26px | 600 |
| Section Heading | 20px | 600 |
| Card Heading | 16px | 600 |
| Statistic Value | 32px | 600 |
| Body Large | 16px | 400 |
| Body, Table Body | 14px | 400 |
| Sidebar, Button | 14px | 500 |
| Table Header | 14px | 600 |
| Caption | 12px | 400 |

Line-height không đơn vị theo thiết lập Phase 04 gồm nội dung `1.5` (`--line-height-body`), tiêu đề `1.25` (`--line-height-heading`) và tiêu đề nhận diện `1.1` (`--line-height-display`).

### School Brand Block

Riêng tên trường dùng `"Times New Roman", Times, serif`, weight 400, line-height 1.15 và màu Ivory. Quy chuẩn này dùng cho cụm nhận diện, gồm Header hiện tại và Sidebar khi triển khai.

| Dòng | Cỡ desktop | Tracking |
|---|---|---|
| TRƯỜNG THPT | 15–16px | 0.2px |
| TỨ SẮC | 23–25px | 0.45px |
| TS SIS | Source Sans 3 · 20–22px · 600 | Mặc định |
| Student Information System | Source Sans 3 · 12px · 400 | Mặc định |

Logo PNG cao 64–76px trên desktop, rộng theo tỷ lệ gốc. Logo cách tên trường 12px. Divider dọc 1 × 40px, trắng 50%, cách hai cụm chữ 24px mỗi bên. TS dùng trắng, SIS dùng Champagne Gold và tên tiếng Anh dùng Ivory.

## Kích thước và khoảng cách

| Hạng mục | Giá trị |
|---|---|
| Sidebar mở / thu gọn | 240px / 72px |
| Header | 64px |
| Padding nội dung / card | 24px / 24px |
| Khoảng cách giữa card | 16–24px |
| Chiều cao input / nút | 40px / 40px |
| Chiều cao hàng bảng | 48px |
| Modal nhỏ / mặc định / lớn | 400px / 560px / 800px |
| Spacing scale | 4, 8, 12, 16, 24, 32, 48, 64px |
| Radius nhỏ / mặc định / lớn | 2px / 4px / 6px |
| Card, Button, Input, Select, Table, Dropdown, Sidebar menu | 4px |
| StatusTag | 2px |
| Modal tiêu chuẩn | 6px |
| Độ dày viền | 1px |

Authentication Modal dùng kích thước và bo góc riêng theo giao diện đã duyệt. Avatar và các điều khiển cần hình tròn giữ hình dạng. Dùng viền mảnh cho bề mặt thông thường và shadow nhẹ cho lớp nổi.

| Token | Giá trị triển khai v2.0 |
|---|---|
| `--shadow-surface` | `none` |
| `--shadow-overlay` | `0 4px 12px rgb(15 23 42 / 8%)` |
| `--focus-width` | `2px` |
| `--focus-color` | Information (`#2563EB`) |

## Quy chuẩn nội bộ v3.0

Các token nội bộ được áp dụng trong MainLayout qua `client/src/styles/internalTokens.module.css`. Tiếp tục dùng các token chung cho Source Sans 3, Navy `#102A46`, Champagne Gold `#D8B56D`, spacing, radius và focus.

| Hạng mục | Quy chuẩn đã duyệt |
|---|---|
| Màu nội bộ | Nền `#F9FAFB`, surface trắng, viền `#E4E7EC`, chữ chính `#101828`, chữ phụ `#667085` |
| MainLayout | Sidebar chính 224px khi mở và 0px khi đóng, sidebar thứ cấp 240px, Header tối thiểu 64px, nội dung desktop padding 32px và gap 24px |
| Điều hướng | Cả hai sidebar dùng chữ cho mục nghiệp vụ. Tiêu đề nhóm 13px/600, màu trắng ở sidebar chính và Academic Navy ở sidebar thứ cấp. Sidebar thứ cấp dùng nền Light Navy `#E8EFF6`, phân nhóm bằng khoảng cách 24px và đẩy workspace trên desktop. Mục hiện tại ở cả hai sidebar dùng Heritage Gold `--color-champagne-gold` và chữ semibold |
| Phân cấp chữ | Tiêu đề trang 28px/600, section 20px/600, body và menu 14px/400, KPI 38px/600, caption 12px/400 |
| KPI | Dải thống kê phẳng, các chỉ số phân cách bằng viền mảnh. Lưới 4 cột chuyển thành 2 cột khi hẹp |
| Button và bộ lọc | Ant Design Button 14px/500, ưu tiên một thao tác chính. Select có trạng thái chọn Light Navy và focus mảnh, giữ thao tác bàn phím |
| Bảng và biểu mẫu | Header bảng 14px/600, body 14px/400, chiều cao hàng một dòng 48px. Cuộn ngang trong bảng khi cần. Dùng label thật, lỗi cạnh trường và trạng thái tải, rỗng, lỗi phù hợp |
| Modal và báo cáo | Dùng Ant Design để giữ focus, Escape và trả focus. ReportPreviewModal xem A4 có vùng cuộn và tải PDF trực tiếp. Tên file lấy ngày lập của báo cáo |
| InstitutionalResourceHub | Khối navy bo 4px nằm trong content container. Nhận cấu hình nhóm thao tác và hiển thị thông tin trường giả định từ cấu hình nhận diện chung |

### TS Heritage Academic × Editorial Enterprise

Sidebar, mục điều hướng hồ sơ và danh mục dùng hàng phẳng với nền trong suốt. Rê chuột thay đổi màu chữ, nhấn giảm opacity, chuyển màu trong 150ms. Mục hiện tại dùng màu thương hiệu và chữ semibold. Focus bàn phím có outline riêng. Khu vực tài khoản ở đáy sidebar chính, tách bằng divider. Thanh điều hướng cuộn riêng.

| Biến thể dữ liệu | Quy chuẩn triển khai |
|---|---|
| Academic Ledger | Header Navy 12px, hàng trắng phân cách ngang, mã ở cỡ caption, tên đậm vừa. Căn phải điểm và sĩ số. Dùng cho Hồ sơ học sinh và danh sách lớp. |
| Editorial Directory | Header nhẹ, bảng danh mục và vùng chi tiết trên cùng workspace. Hàng đang chọn nhấn bằng màu chữ Navy và weight semibold. Dùng cho giáo viên, môn học. |
| Academic Grid | Giữ header và cột định danh khi cuộn, đường phân cách cột cho vùng thao tác. Số dùng tabular numerals. BM4 có focus theo ô, dấu hiệu lỗi và cột TBM riêng. |
| Official Document | Tiêu đề Times New Roman, nhận diện trường và đường kẻ vàng. Bảng báo cáo dùng đường ngang và căn phải số liệu. BM1 và BM5 có bố cục in riêng. |

Giữ bố cục đã duyệt khi mở rộng module. Kiểm tra tên truy cập, focus nhìn thấy, layout hẹp và reduced motion. Theme Ant Design chung và giao diện công khai giữ các thông số hiện hành.

## Iconography

Dùng một bộ icon nhất quán, ưu tiên hệ sinh thái Ant Design. Giữ cùng phong cách và kích thước trong một nhóm điều khiển. Nút chỉ có icon cần tên truy cập. Icon trang trí không cần được trình đọc màn hình đọc lên.

## Motion

Landing Page dùng Seamless Brand Transition V10.1 với timeline 2650ms. Cụm thương hiệu về Header đồng thời với hiệu ứng vào trang từ mốc 1550ms. Dùng `--entrance-easing` cho lớp xuất hiện, easing riêng cho chuyển động của cụm thương hiệu và chuyển động tuyến tính cho vệt viền. Xem [Motion Design Guidelines](UI_GUIDELINES.md#motion-design-guidelines).
