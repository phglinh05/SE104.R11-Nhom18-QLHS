# Asset Manifest

## Tài nguyên đang dùng và tệp nguồn

Đường dẫn trong bảng này tương đối so với `client/public/assets/`. Kích thước và dung lượng của các file đã nhập là số đo thực tế. AVAILABLE xác nhận file có mặt và đọc được. Quyền sử dụng ảnh cần được xác nhận riêng.

| Asset | Đường dẫn | Định dạng | Kích thước / dung lượng | Mục đích | Nguồn và giấy phép | Trạng thái |
|---|---|---|---|---|---|---|
| Huy hiệu TS SIS | `branding/ts-school-emblem.png` | PNG, có alpha | 1254 × 1254 px · 1 386 607 byte | Landing, Sidebar, Resource Hub và văn bản | Ảnh AI do người dùng cung cấp cho đồ án | AVAILABLE |
| Favicon | `branding/ts-favicon.png` | PNG, có alpha | 64 × 64 px | Nhận diện trên tab trình duyệt | Thu nhỏ từ huy hiệu TS SIS | AVAILABLE |
| Ảnh hero | `images/campus-hero.jpg` | JPEG | 2000 × 1332 px · 697 051 byte | Toàn cảnh khuôn viên ở Landing | Bản gốc từ Downloads theo chỉ định của người dùng. Người dùng đã xác nhận quyền phân phối | AVAILABLE |
| Ảnh xác thực | `images/ts-campus-clocktower.webp` | WebP | 1024 × 1536 px · 519 880 byte | Tháp đồng hồ ở Login Modal | Chuyển mã từ PNG do người dùng cung cấp | AVAILABLE |
| Source Sans 3 Variable | `fonts/source-sans-3/SourceSans3-VariableFont_wght.ttf` | TTF variable | Trục 200–900 · 642 476 byte | Font ứng dụng v3.0, dùng 400/500/600/700 | Gói `Be_Vietnam_Pro,Noto_Serif,Source_Sans_3.zip` do người dùng cung cấp · [OFL 1.1](../../client/public/assets/fonts/source-sans-3/OFL.txt) | AVAILABLE |
| Noto Serif Bold | `fonts/noto-serif/NotoSerif-Bold.ttf` | TTF tĩnh | 700 · 506 864 byte | Tiêu đề nhận diện Landing | Gói `Noto_Serif` · [OFL 1.1](../../client/public/assets/fonts/noto-serif/OFL.txt) | AVAILABLE |

## Kiểm tra và phần còn thiếu

- Source Sans 3 đã được kiểm tra trục weight và ký tự tiếng Việt, gồm nguyên âm có dấu, Đ/đ và các dấu tổ hợp. Noto Serif đã được kiểm tra ở Phase 03.2. Font hiện dùng ở định dạng TTF, gồm cả Source Sans 3 dùng khi dựng PDF.
- Huy hiệu giữ nguyên file PNG gốc. Kiểm tra kênh alpha xác nhận 800 011 pixel trong suốt hoàn toàn.
- Tên và đường dẫn nhận diện trong frontend được quản lý tại `client/src/config/brand.js`.
