import { stillStudying } from './academic.js'
import { scoreCells, termScoreTypes, withScores } from './scores.js'
import { conflict, requireTransaction } from './transaction.js'

// DAL cho các màn Admin: đọc toàn bộ dữ liệu học vụ của một năm học và ghi lớp, tài khoản.
const accountColumns = 'MaTaiKhoan,TenDangNhap,Email,VaiTro,HoTenAdmin,MaHocSinh,MaGiaoVien,BiKhoa,PhienBan'

export function adminDirectoryRepository(db) {
  async function all(sql, values = []) {
    const [rows] = await db.execute(sql, values)
    return rows
  }
  async function first(sql, values = []) {
    const [[row]] = await db.execute(sql, values)
    return row ?? null
  }

  return {
    years() {
      return all('SELECT MaNamHoc,NamBatDau,NgayBatDau,NgayKetThuc FROM NAMHOC ORDER BY NamBatDau')
    },
    async terms(yearId) {
      const terms = await all(`SELECT MaHocKy,MaNamHoc,SoKy,NgayBatDau,NgayKetThuc,DaChot,NguongMonKhiChot,NguongKyKhiChot FROM HOCKY
        WHERE MaNamHoc=? ORDER BY SoKy`, [yearId])
      for (const term of terms) term.LoaiDiem = await termScoreTypes(db, term.MaHocKy)
      return terms
    },
    levels() {
      return all('SELECT MaKhoi,TenKhoi FROM KHOI ORDER BY TenKhoi')
    },
    findLevel(levelId) {
      return first('SELECT MaKhoi,TenKhoi FROM KHOI WHERE MaKhoi=?', [levelId])
    },
    classes(yearId) {
      return all(`SELECT l.MaLop,l.TenLop,l.MaKhoi,k.TenKhoi,l.HoatDong,l.PhienBan,
          p.MaGiaoVien AS MaGVCN,p.PhienBan AS PhienBanCN
        FROM LOP l JOIN KHOI k USING (MaKhoi) LEFT JOIN PHANCONGCHUNHIEM p ON p.MaLop=l.MaLop
        WHERE l.MaNamHoc=? ORDER BY k.TenKhoi,l.TenLop`, [yearId])
    },
    students() {
      return all('SELECT MaHocSinh,HoTen,GioiTinh,NgaySinh,DiaChi,Email,PhienBan,NgayNghi,LyDoNghi,GhiChuNghi,NgayTotNghiep FROM HOCSINH ORDER BY MaHocSinh')
    },
    enrollments(yearId) {
      return all(`SELECT e.MaHocSinh,e.MaHocKy,e.MaLop,${stillStudying} AS ConHoc FROM XEPLOP e
        JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        WHERE e.MaNamHoc=? ORDER BY e.MaHocSinh,k.SoKy`, [yearId])
    },
    teachers() {
      return all('SELECT MaGiaoVien,HoTen,Email,HoatDong,PhienBan FROM GIAOVIEN ORDER BY MaGiaoVien')
    },
    subjects() {
      return all('SELECT MaMonHoc,TenMonHoc,HoatDong,PhienBan FROM MONHOC ORDER BY MaMonHoc')
    },
    offerings(yearId) {
      return all(`SELECT s.MaHocKy,s.MaMonHoc,s.TinhVaoTongKet FROM MONHOCKY s JOIN HOCKY k USING (MaHocKy)
        WHERE k.MaNamHoc=? ORDER BY s.MaHocKy,s.MaMonHoc`, [yearId])
    },
    teaching(yearId) {
      return all(`SELECT MaLop,MaHocKy,MaMonHoc,MaGiaoVien,PhienBan FROM PHANCONGGIANGDAY
        WHERE MaNamHoc=? ORDER BY MaLop,MaHocKy,MaMonHoc`, [yearId])
    },
    gradebooks(yearId) {
      return all('SELECT MaBangDiem,MaLop,MaHocKy,MaMonHoc,PhienBan FROM BANGDIEM WHERE MaNamHoc=?', [yearId])
    },
    async grades(yearId) {
      return withScores(await all(`SELECT b.MaLop,b.MaHocKy,b.MaMonHoc,d.MaHocSinh,${scoreCells('d')}
        FROM CTBANGDIEMMON d JOIN BANGDIEM b USING (MaBangDiem) WHERE b.MaNamHoc=?`, [yearId]))
    },
    accounts() {
      return all(`SELECT ${accountColumns} FROM TAIKHOAN ORDER BY MaTaiKhoan`)
    },
    async insertClass({ name, levelId, yearId }) {
      requireTransaction(db)
      const [result] = await db.execute('INSERT INTO LOP (TenLop,MaKhoi,MaNamHoc) VALUES (?,?,?)', [name, levelId, yearId])
      return result.insertId
    },
    findClass(classId, lock = false) {
      if (lock) requireTransaction(db)
      return first(`SELECT MaLop,TenLop,MaKhoi,MaNamHoc,HoatDong,PhienBan FROM LOP WHERE MaLop=?${lock ? ' FOR UPDATE' : ''}`, [classId])
    },
    async updateClass({ id, version, name, levelId, active }) {
      requireTransaction(db)
      const [result] = await db.execute(`UPDATE LOP SET TenLop=?,MaKhoi=?,HoatDong=?,PhienBan=PhienBan+1
        WHERE MaLop=? AND PhienBan=?`, [name, levelId, active, id, version])
      if (result.affectedRows !== 1) throw conflict('Class version changed')
    },
    async updateAccount({ id, version, username, adminName, email }) {
      requireTransaction(db)
      const [result] = await db.execute(`UPDATE TAIKHOAN SET TenDangNhap=?,HoTenAdmin=?,Email=?,PhienBan=PhienBan+1
        WHERE MaTaiKhoan=? AND PhienBan=?`, [username, adminName, email, id, version])
      if (result.affectedRows !== 1) throw conflict('Account version changed')
    },
  }
}
