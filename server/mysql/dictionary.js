import { writeFile } from 'node:fs/promises'
import { localPool } from './local.js'

const meanings = {
  MaKhoi: ['Định danh khối', '1'], TenKhoi: ['Tên khối', '10'], MaLop: ['Định danh lớp trong năm', '42'],
  MaNamHoc: ['Khóa định danh năm học', '1'], NamBatDau: ['Năm bắt đầu', '2080'],
  NgayBatDau: ['Ngày bắt đầu theo lịch', '2080-09-01'], NgayKetThuc: ['Ngày kết thúc theo lịch', '2081-06-30'],
  MaHocKy: ['Định danh kỳ thuộc một năm', '2'], SoKy: ['Số kỳ trong năm', '1'], DaChot: ['Trạng thái chốt kỳ', '0'],
  NguongMonKhiChot: ['Ngưỡng môn tại lúc đóng kỳ', '5.00'], NguongKyKhiChot: ['Ngưỡng kỳ tại lúc đóng kỳ', '5.00'],
  PhienBanThamSoKhiChot: ['Phiên bản cấu hình tại lúc đóng kỳ', '1'], Id: ['Định danh dòng cấu hình hiện hành', '1'],
  TuoiToiThieu: ['Tuổi tiếp nhận tối thiểu', '15'], TuoiToiDa: ['Tuổi tiếp nhận tối đa', '20'],
  SiSoToiDa: ['Giới hạn sĩ số', '40'], DiemDatMon: ['Ngưỡng môn', '5.00'], DiemDatHocKy: ['Ngưỡng học kỳ', '5.00'],
  PhienBan: ['Phiên bản chống ghi đè', '1'], TenLop: ['Tên lớp trong năm', '10A1'], HoatDong: ['Cờ hoạt động danh mục', '1'],
  MaHocSinh: ['Khóa hồ sơ học sinh ổn định', '101'], HoTen: ['Tên hiển thị của hồ sơ', 'Hồ sơ thử'],
  GioiTinh: ['Giá trị giới tính theo miền đã duyệt ở BUS', 'Nam'], NgaySinh: ['Ngày sinh', '2084-03-01'],
  NgayNghi: ['Ngày nghỉ học, chuyển trường hoặc thôi học, NULL là đang học', 'NULL'], LyDoNghi: ['Nghỉ học, Chuyển trường hoặc Buộc thôi học', 'NULL'],
  NgayChot: ['Ngày chốt học kỳ, NULL là đang mở', 'NULL'], GhiChuNghi: ['Trường chuyển đến, số quyết định hoặc ghi chú khi nghỉ', 'NULL'], NgayTotNghiep: ['Ngày xác nhận tốt nghiệp, NULL là chưa', 'NULL'],
  DiaChi: ['Địa chỉ hồ sơ', 'Địa chỉ fixture'], Email: ['Địa chỉ email hồ sơ hoặc projection liên kết', 'fixture@example.test'],
  EmailChuan: ['Email chuẩn hóa tự sinh để kiểm tra trùng', 'fixture@example.test'], XepLuc: ['UTC ghi nhận xếp lớp', '2100-09-01 00:00:00'],
  MaMonHoc: ['Định danh môn ổn định', '5'], TenMonHoc: ['Tên môn danh mục', 'Môn fixture'],
  TinhVaoTongKet: ['Môn được tính tổng kết trong kỳ', '1'], MaGiaoVien: ['Định danh hồ sơ giáo viên', '4'],
  MaTaiKhoan: ['Định danh tài khoản', '7'], TenDangNhap: ['Tên đăng nhập', 'fixture-admin'],
  TenDangNhapChuan: ['Tên đăng nhập chuẩn hóa tự sinh', 'fixture-admin'], VaiTro: ['Vai trò nghiệp vụ', 'TEACHER'],
  HoTenAdmin: ['Tên hiển thị dành riêng cho Admin', 'Admin fixture'], BiKhoa: ['Tài khoản bị khóa', '0'],
  PasswordHash: ['Hash dành cho xác thực Phase 13', 'NULL'], TaoLuc: ['Thời gian tạo UTC', '2100-09-01 00:00:00'],
  CapNhatLuc: ['Thời gian cập nhật UTC', '2100-09-02 00:00:00'], MaSuKien: ['Định danh sự kiện audit', '10'],
  HanhDong: ['Loại thao tác được whitelist', 'assign'], LoaiTaiNguyen: ['Loại tài nguyên được whitelist', 'teaching'],
  KhoaTaiNguyen: ['Khóa tài nguyên dạng số hoặc tổ hợp số', '1:2:3'], TuongQuan: ['Mã liên kết yêu cầu', 'fixture-request'],
  Truoc: ['Giá trị thay đổi trước thao tác theo allowlist', '{"teacherId":1}'], Sau: ['Giá trị thay đổi sau thao tác theo allowlist', '{"teacherId":2}'],
  MaBangDiem: ['Định danh đầu bảng điểm', '8'], MaLoaiDiem: ['Mã loại điểm', '15PHUT'], TenLoaiDiem: ['Tên loại điểm', 'Điểm 15 phút'],
  ThuTu: ['Thứ tự hiển thị loại điểm', '1'], SoCot: ['Số cột điểm mỗi môn trong một học kỳ, 0 là không dùng', '1'], HeSo: ['Hệ số khi tính trung bình môn', '2.00'],
  Lan: ['Cột điểm thứ mấy của loại điểm', '1'], Diem: ['Điểm của một lần kiểm tra', '8.00'],
  DiemToiThieu: ['Điểm nhỏ nhất được nhập', '0.00'], DiemToiDa: ['Điểm lớn nhất được nhập', '10.00'],
  MaQuyen: ['Định danh quyền bổ sung của giáo viên', '3'],
  LoaiQuyen: ['XEM_LOP xem cả lớp, XEM_DIEM xem điểm một môn, NHAP_DIEM nhập và sửa điểm một môn', 'NHAP_DIEM'],
  KhoaMon: ['Mã môn hoặc 0 khi quyền áp dụng cả lớp, tự sinh để chống trùng', '5'],
  MaBaoCaoTKMon: ['Định danh báo cáo tổng kết môn', '9'], MaBaoCaoTKHocKy: ['Định danh báo cáo tổng kết kỳ', '9'],
  NguoiLap: ['Actor lập bản tổng kết', '7'], ThoiDiemLap: ['Thời gian tạo snapshot UTC', '2100-12-01 00:00:00'],
  NhanNamHoc: ['Nhãn năm học tại lúc lập', '2100–2101'], NhanHocKy: ['Nhãn kỳ tại lúc lập', 'Học kỳ I'],
  NhanKhoiLoc: ['Bộ lọc khối tại lúc lập', '10'], TenMonSnapshot: ['Tên môn cố định trong snapshot', 'Môn fixture'],
  DanhMucMonSnapshot: ['Danh mục được dùng khi tổng kết kỳ', '[{"id":1,"name":"Môn fixture"}]'],
  PhienBanTinh: ['Phiên bản quy tắc tính báo cáo', 'fixture-v1'], KhoaYeuCau: ['Khóa chống gửi lặp', 'report-request'],
  DauVanTay: ['SHA-256 đầu vào chuẩn hóa do BUS cung cấp', '32 byte'], TenLopSnapshot: ['Nhãn lớp lúc lập', '10A1'],
  NhanKhoiSnapshot: ['Nhãn khối lúc lập', '10'], SiSo: ['Mẫu số tính tỷ lệ', '40'], SoLuongDat: ['Số học sinh đạt', '30'],
  SoLuongThieu: ['Số học sinh thiếu điểm', '2'], TiLe: ['Tỷ lệ đạt, NULL khi lớp rỗng', '75.00'],
  version: ['Tên migration theo thứ tự', '001_academic_context.sql'], checksum: ['SHA-256 tệp migration', '64 ký tự hex'],
  schema_hash: ['SHA-256 định nghĩa schema sau bước này', '64 ký tự hex'], applied_at: ['UTC hoàn tất migration', '2100-09-01 00:00:00'],
}

const pool = localPool('test', 'migration')
try {
  const [columns] = await pool.query(`SELECT TABLE_NAME t,COLUMN_NAME c,COLUMN_TYPE ty,DATA_TYPE dt,IS_NULLABLE n,
    COLUMN_DEFAULT d,EXTRA e,GENERATION_EXPRESSION g,COLLATION_NAME co
    FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,ORDINAL_POSITION`)
  const [keys] = await pool.query(`SELECT k.TABLE_NAME t,k.COLUMN_NAME c,k.CONSTRAINT_NAME n,b.CONSTRAINT_TYPE kind,
    k.REFERENCED_TABLE_NAME rt,k.REFERENCED_COLUMN_NAME rc,k.ORDINAL_POSITION o
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.TABLE_CONSTRAINTS b USING (CONSTRAINT_SCHEMA,TABLE_NAME,CONSTRAINT_NAME)
    WHERE k.TABLE_SCHEMA=DATABASE() ORDER BY k.TABLE_NAME,k.CONSTRAINT_NAME,k.ORDINAL_POSITION`)
  const [checks] = await pool.query(`SELECT b.TABLE_NAME t,c.CHECK_CLAUSE clause FROM information_schema.TABLE_CONSTRAINTS b
    JOIN information_schema.CHECK_CONSTRAINTS c USING (CONSTRAINT_SCHEMA,CONSTRAINT_NAME)
    WHERE b.TABLE_SCHEMA=DATABASE() AND b.CONSTRAINT_TYPE='CHECK' ORDER BY b.TABLE_NAME,b.CONSTRAINT_NAME`)
  // MySQL trả chữ có dấu trong CHECK dưới dạng từng byte.
  for (const check of checks) {
    if (!/[^\u0000-\u00ff]/u.test(check.clause)) check.clause = Buffer.from(check.clause, 'latin1').toString('utf8')
  }
  const [indexes] = await pool.query(`SELECT TABLE_NAME t,INDEX_NAME n,COLUMN_NAME c,NON_UNIQUE u FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,INDEX_NAME,SEQ_IN_INDEX`)
  const tables = [...new Set(columns.map(row => row.t))]
  const escape = value => String(value).replaceAll('|', '\\|').replace(/[\r\n]+/gu, ' ')
  const group = (rows, key) => Map.groupBy(rows, key)
  const lines = ['# Từ điển dữ liệu Phase 12.2', '',
    'Các kiểu, giá trị mặc định, khóa, CHECK và thứ tự index dưới đây được đọc trực tiếp từ MySQL 8.4.8 sau migration 010. Ví dụ là dữ liệu giả lập. FK dùng chính sách mặc định RESTRICT, riêng DIEMTHANHPHAN xóa theo CTBANGDIEMMON. Dấu — ở cột DEFAULT nghĩa là không có giá trị mặc định rõ ràng hoặc NULL ngầm theo nullable.', '',
    '[Mô hình và quy tắc lịch sử](DATABASE_FOUNDATION.md)', '', '## ERD vật lý', '', '```mermaid', 'erDiagram']
  for (const [name, children] of group(keys.filter(key => key.rt), key => key.t + ':' + key.n)) {
    const { t, rt } = children[0]
    const childIsUnique = [...group(indexes.filter(index => index.t === t && index.u === 0), index => index.n).values()]
      .some(index => index.length === children.length && index.every(entry => children.some(child => child.c === entry.c)))
    const optional = children.some(child => columns.find(col => col.t === t && col.c === child.c).n === 'YES')
    lines.push(`    ${rt} ${optional ? 'o|' : '||'}--${childIsUnique ? 'o|' : 'o{'} ${t} : ${name.split(':')[1]}`)
  }
  for (const table of tables) {
    lines.push(`    ${table} {`)
    for (const column of columns.filter(row => row.t === table)) {
      const columnKeys = keys.filter(key => key.t === table && key.c === column.c)
      const markers = [
        columnKeys.some(key => key.kind === 'PRIMARY KEY') && 'PK',
        columnKeys.some(key => key.kind === 'FOREIGN KEY') && 'FK',
        columnKeys.some(key => key.kind === 'UNIQUE') && 'UK',
      ].filter(Boolean)
      lines.push(`        ${column.dt} ${column.c}${markers.length ? ' ' + markers.join(', ') : ''}`)
    }
    lines.push('    }')
  }
  lines.push('```', '')
  for (const table of tables) {
    lines.push('## ' + table, '', '| Cột | Ý nghĩa | SQL | NULL | Mặc định / dẫn xuất | Khóa và kiểm tra | Ví dụ | Lịch sử và độ nhạy |', '| --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const col of columns.filter(row => row.t === table)) {
      const meaning = meanings[col.c]
      if (!meaning) throw new Error('Missing meaning: ' + table + '.' + col.c)
      const history = /^(?:CT)?BAOCAO|^NHATKY|^SCHEMA/u.test(table) ? 'Bất biến sau khi ghi' :
        /XEPLOP|PHANCONG|HOCKY|BANGDIEM|MONHOCKY/u.test(table) ? 'Giữ phiên hoặc kỳ lịch sử' : 'Giữ định danh đã tham chiếu'
      const sensitivity = col.c === 'PasswordHash' ? 'Bí mật xác thực' :
        /^(?:TenDangNhap|Email|HoTen|NgaySinh|GioiTinh|DiaChi|MaHocSinh|MaTaiKhoan|NguoiLap|MaGiaoVien|Diem$|Truoc|Sau)/u.test(col.c) ? 'Hạn chế' : 'Nội bộ'
      const constraints = keys.filter(key => key.t === table && key.c === col.c)
        .map(key => key.kind + ' ' + key.n + (key.rt ? ' → ' + key.rt + '.' + key.rc : ''))
      if (checks.some(check => check.t === table && check.clause.includes('`' + col.c + '`'))) constraints.push('CHECK bên dưới')
      lines.push('| ' + [col.c, meaning[0], col.ty + (col.co ? ' · ' + col.co : ''), col.n, col.g || [col.d, col.e].filter(Boolean).join(' ') || '—',
        constraints.join(' / ') || '—', meaning[1], history + ' · ' + sensitivity].map(escape).join(' | ') + ' |')
    }
    lines.push('')
    for (const check of checks.filter(row => row.t === table)) lines.push('- CHECK `' + check.clause.replaceAll('`', '') + '`')
    for (const [name, parts] of group(indexes.filter(row => row.t === table), row => row.n)) {
      lines.push('- ' + (parts[0].u === 0 ? 'UNIQUE/PK' : 'INDEX') + ' `' + name + ' (' + parts.map(row => row.c).join(', ') + ')`')
    }
    lines.push('')
  }
  await writeFile(new URL('../../docs/DATABASE_DATA_DICTIONARY.md', import.meta.url), lines.join('\n'))
  console.log('Documented', tables.length, 'tables and', columns.length, 'columns')
} finally {
  await pool.end()
}
