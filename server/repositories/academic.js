import { conflict, requireTransaction } from './transaction.js'

const studentColumns = 'h.MaHocSinh, h.HoTen, h.GioiTinh, h.NgaySinh, h.DiaChi, h.Email, h.PhienBan, h.NgayNghi, h.LyDoNghi, h.GhiChuNghi, h.NgayTotNghiep'
// Học sinh nghỉ trước hoặc trong học kỳ thì không còn trong danh sách lớp của kỳ đó; kỳ đã học xong vẫn giữ.
// Kỳ chốt sớm thì danh sách giữ theo ngày chốt.
export const stillStudying = '(h.NgayNghi IS NULL OR h.NgayNghi>LEAST(k.NgayKetThuc,COALESCE(k.NgayChot,k.NgayKetThuc)))'
const limits = (limit = 25, offset = 0) => {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0) {
    throw new RangeError('Invalid pagination')
  }
  return [limit, offset]
}

export function scoreDecimal(value) {
  if (value === null || (typeof value === 'string' && /^(?:[0-9](?:\.\d{1,2})?|10(?:\.0{1,2})?)$/u.test(value))) return value
  throw new RangeError('Grade must be NULL or decimal text in 0–10 with up to two places')
}

export function academicRepository(db) {
  async function first(sql, values) {
    const [[row]] = await db.execute(sql, values)
    return row ?? null
  }

  return {
    findTerm(termId) {
      return first(`SELECT k.MaHocKy,k.MaNamHoc,k.SoKy,k.DaChot,k.NguongMonKhiChot,k.NguongKyKhiChot,k.TinhDiemCuoiKy,k.NhieuCotDiem,n.NamBatDau
        FROM HOCKY k JOIN NAMHOC n USING (MaNamHoc) WHERE k.MaHocKy=?`, [termId])
    },
    findClass(id) {
      return first(`SELECT l.MaLop,l.MaNamHoc,l.TenLop,l.HoatDong,k.TenKhoi FROM LOP l JOIN KHOI k USING (MaKhoi) WHERE l.MaLop=?`, [id])
    },
    findEnrollment(studentId, termId) {
      return first('SELECT MaHocSinh,MaLop,MaNamHoc,MaHocKy FROM XEPLOP WHERE MaHocSinh=? AND MaHocKy=?',
        [studentId, termId])
    },
    lockEnrollment(studentId, termId) {
      requireTransaction(db)
      return first('SELECT MaLop FROM XEPLOP WHERE MaHocSinh=? AND MaHocKy=? FOR UPDATE', [studentId, termId])
    },
    async identityCandidates(birth) {
      const [rows] = await db.execute('SELECT MaHocSinh,HoTen,GioiTinh FROM HOCSINH WHERE NgaySinh=?', [birth])
      return rows
    },
    async reportClasses(yearId, classId) {
      const [rows] = await db.execute(`SELECT l.MaLop,l.TenLop,k.TenKhoi FROM LOP l JOIN KHOI k USING (MaKhoi)
        WHERE l.MaNamHoc=? AND (? IS NULL OR l.MaLop=?) ORDER BY l.MaLop`, [yearId, classId, classId])
      return rows
    },
    async reportGrades(termId, classId, subjectId) {
      const [rows] = await db.execute(`SELECT e.MaLop,e.MaHocSinh,s.MaMonHoc,d.Diem15Phut,d.Diem1Tiet,d.DiemCuoiKy,d.CacDiem15Phut,d.CacDiem1Tiet,k.TinhDiemCuoiKy,k.NhieuCotDiem
        FROM XEPLOP e JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        JOIN MONHOCKY s ON s.MaHocKy=e.MaHocKy
        LEFT JOIN BANGDIEM b ON b.MaLop=e.MaLop AND b.MaHocKy=e.MaHocKy AND b.MaMonHoc=s.MaMonHoc
        LEFT JOIN CTBANGDIEMMON d ON d.MaBangDiem=b.MaBangDiem AND d.MaHocSinh=e.MaHocSinh
        WHERE e.MaHocKy=? AND ${stillStudying} AND (? IS NULL OR e.MaLop=?) AND (? IS NULL OR s.MaMonHoc=?)
        AND (? IS NOT NULL OR s.TinhVaoTongKet=1) ORDER BY e.MaLop,e.MaHocSinh,s.MaMonHoc`,
      [termId, classId, classId, subjectId, subjectId, subjectId])
      return rows
    },
    gradebookHeader({ classId, termId, subjectId }) {
      return first('SELECT MaBangDiem,PhienBan FROM BANGDIEM WHERE MaLop=? AND MaHocKy=? AND MaMonHoc=?',
        [classId, termId, subjectId])
    },
    async insertStudent({ name, gender, birth, address, email }) {
      const [result] = await db.execute('INSERT INTO HOCSINH (HoTen,GioiTinh,NgaySinh,DiaChi,Email) VALUES (?,?,?,?,?)',
        [name, gender, birth, address, email])
      return result.insertId
    },
    async updateStudent({ id, version, name, gender, birth, address, email }) {
      requireTransaction(db)
      const [result] = await db.execute(`UPDATE HOCSINH SET HoTen=?,GioiTinh=?,NgaySinh=?,DiaChi=?,Email=?,PhienBan=PhienBan+1
        WHERE MaHocSinh=? AND PhienBan=?`, [name, gender, birth, address, email, id, version])
      if (result.affectedRows !== 1) throw conflict('Student version changed')
    },
    async findStudent(id) {
      return first(`SELECT ${studentColumns} FROM HOCSINH h WHERE h.MaHocSinh=?`, [id])
    },
    async searchStudents({ prefix = '', studentId = null, classId = null, termId = null, limit, offset } = {}) {
      const escaped = prefix.replace(/[!%_]/gu, character => '!' + character)
      const [rows] = await db.execute(
        `SELECT h.MaHocSinh,h.HoTen FROM HOCSINH h WHERE h.HoTen LIKE ? ESCAPE '!'
        AND (? IS NULL OR h.MaHocSinh=?)
        AND (? IS NULL OR EXISTS (SELECT 1 FROM XEPLOP e JOIN HOCKY k ON k.MaHocKy=e.MaHocKy WHERE ${stillStudying} AND e.MaHocSinh=h.MaHocSinh AND e.MaLop=? AND e.MaHocKy=?))
        ORDER BY h.HoTen,h.MaHocSinh LIMIT ? OFFSET ?`,
        [escaped + '%', studentId, studentId, classId, classId, termId, ...limits(limit, offset)],
      )
      return rows
    },
    async roster(classId, termId) {
      const [rows] = await db.execute(`SELECT h.MaHocSinh, h.HoTen
        FROM XEPLOP e JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        WHERE e.MaLop=? AND e.MaHocKy=? AND ${stillStudying} ORDER BY e.MaHocSinh`, [classId, termId])
      return rows
    },
    async enrollmentHistory(studentId) {
      const [rows] = await db.execute(`SELECT e.MaHocKy,e.MaLop,l.TenLop,e.MaNamHoc,n.NamBatDau,k.SoKy,e.XepLuc
        FROM XEPLOP e JOIN LOP l ON l.MaLop=e.MaLop JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        JOIN NAMHOC n ON n.MaNamHoc=e.MaNamHoc WHERE e.MaHocSinh=? ORDER BY n.NamBatDau DESC,k.SoKy DESC`, [studentId])
      return rows
    },
    async teachingSlots(teacherId, termId) {
      const [rows] = await db.execute(`SELECT p.MaLop,p.MaMonHoc,p.MaHocKy,p.PhienBan,l.TenLop,m.TenMonHoc
        FROM PHANCONGGIANGDAY p JOIN LOP l ON l.MaLop=p.MaLop JOIN MONHOC m ON m.MaMonHoc=p.MaMonHoc
        WHERE p.MaGiaoVien=? AND p.MaHocKy=? ORDER BY p.MaLop,p.MaMonHoc`, [teacherId, termId])
      return rows
    },
    async assignedStudents(teacherId, termId, { prefix = '', studentId = null, classId = null, limit, offset } = {}) {
      const escaped = prefix.replace(/[!%_]/gu, character => '!' + character)
      const [rows] = await db.execute(`SELECT e.MaLop,h.MaHocSinh,h.HoTen FROM (
        SELECT MaLop FROM PHANCONGGIANGDAY WHERE MaGiaoVien=? AND MaHocKy=?
        UNION
        SELECT MaLop FROM PHANCONGCHUNHIEM WHERE MaGiaoVien=? AND MaNamHoc=
          (SELECT MaNamHoc FROM HOCKY WHERE MaHocKy=?)
        UNION
        SELECT MaLop FROM QUYENGIAOVIEN WHERE MaGiaoVien=? AND MaHocKy=?
        ) assignments JOIN XEPLOP e ON e.MaLop=assignments.MaLop AND e.MaHocKy=?
        JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh
        JOIN HOCKY k ON k.MaHocKy=e.MaHocKy WHERE ${stillStudying} AND h.HoTen LIKE ? ESCAPE '!'
        AND (? IS NULL OR h.MaHocSinh=?) AND (? IS NULL OR e.MaLop=?)
        ORDER BY e.MaLop,h.MaHocSinh LIMIT ? OFFSET ?`,
      [teacherId, termId, teacherId, termId, teacherId, termId, termId, escaped + '%', studentId, studentId, classId, classId, ...limits(limit, offset)])
      return rows
    },
    async gradebook(classId, termId, subjectId) {
      const [rows] = await db.execute(`SELECT e.MaHocSinh,h.HoTen,b.MaBangDiem,b.PhienBan,g.Diem15Phut,g.Diem1Tiet,g.DiemCuoiKy,g.CacDiem15Phut,g.CacDiem1Tiet,k.TinhDiemCuoiKy,k.NhieuCotDiem
        FROM XEPLOP e JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        LEFT JOIN BANGDIEM b ON b.MaLop=e.MaLop AND b.MaHocKy=e.MaHocKy AND b.MaMonHoc=?
        LEFT JOIN CTBANGDIEMMON g ON g.MaBangDiem=b.MaBangDiem AND g.MaHocSinh=e.MaHocSinh
        WHERE e.MaLop=? AND e.MaHocKy=? AND ${stillStudying} ORDER BY e.MaHocSinh`, [subjectId, classId, termId])
      return rows
    },
    async results(studentId, termId, subjectIds) {
      if (subjectIds?.length === 0) return []
      const filter = subjectIds ? ' AND s.MaMonHoc IN (' + subjectIds.map(() => '?').join(',') + ')' : ''
      const [rows] = await db.execute(`SELECT s.MaMonHoc,m.TenMonHoc,e.MaLop,d.Diem15Phut,d.Diem1Tiet,d.DiemCuoiKy,d.CacDiem15Phut,d.CacDiem1Tiet,k.TinhDiemCuoiKy,k.NhieuCotDiem
        FROM MONHOCKY s JOIN MONHOC m ON m.MaMonHoc=s.MaMonHoc JOIN HOCKY k ON k.MaHocKy=s.MaHocKy
        LEFT JOIN XEPLOP e ON e.MaHocSinh=? AND e.MaHocKy=s.MaHocKy
        LEFT JOIN BANGDIEM b ON b.MaLop=e.MaLop AND b.MaHocKy=s.MaHocKy AND b.MaMonHoc=s.MaMonHoc
        LEFT JOIN CTBANGDIEMMON d ON d.MaBangDiem=b.MaBangDiem AND d.MaHocSinh=e.MaHocSinh
        WHERE s.MaHocKy=? AND s.TinhVaoTongKet=1${filter} ORDER BY s.MaMonHoc`, [studentId, termId, ...(subjectIds ?? [])])
      return rows
    },
    async termSubjects(termId) {
      const [rows] = await db.execute(`SELECT m.MaMonHoc,m.TenMonHoc,m.HoatDong,p.TinhVaoTongKet
        FROM MONHOCKY p JOIN MONHOC m ON m.MaMonHoc=p.MaMonHoc WHERE p.MaHocKy=? ORDER BY m.TenMonHoc,m.MaMonHoc`, [termId])
      return rows
    },
    // BUS must lock in this order and check policy, period state and authorization before writing.
    async lockClassTerm(classId, termId, { countRoster = true } = {}) {
      requireTransaction(db)
      const policy = await first('SELECT SiSoToiDa, PhienBan FROM THAMSO WHERE Id=1 FOR SHARE', [])
      const term = await first('SELECT MaNamHoc, DaChot FROM HOCKY WHERE MaHocKy=? FOR SHARE', [termId])
      if (!policy || !term) return null
      const group = await first('SELECT MaLop, MaNamHoc, HoatDong FROM LOP WHERE MaLop=? AND MaNamHoc=? FOR UPDATE',
        [classId, term.MaNamHoc])
      if (!group) return null
      if (!countRoster) return { ...term, ...group, ...policy }
      const [rows] = await db.execute(`SELECT e.MaHocSinh FROM XEPLOP e JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh
        JOIN HOCKY k ON k.MaHocKy=e.MaHocKy WHERE e.MaLop=? AND e.MaHocKy=? AND ${stillStudying} FOR UPDATE OF e`, [classId, termId])
      return { ...term, ...group, ...policy, rosterCount: rows.length }
    },
    async lockStudent(id) {
      requireTransaction(db)
      return first('SELECT MaHocSinh,NgayNghi,NgayTotNghiep,PhienBan FROM HOCSINH WHERE MaHocSinh=? FOR UPDATE', [id])
    },
    async addEnrollment({ studentId, termId, yearId, classId }) {
      requireTransaction(db)
      await db.execute('INSERT INTO XEPLOP (MaHocSinh,MaHocKy,MaNamHoc,MaLop,XepLuc) VALUES (?,?,?,?,UTC_TIMESTAMP(6))',
        [studentId, termId, yearId, classId])
    },
    async insertGradebook({ classId, termId, subjectId, yearId }) {
      requireTransaction(db)
      const [row] = await db.execute('INSERT INTO BANGDIEM (MaLop,MaHocKy,MaMonHoc,MaNamHoc) VALUES (?,?,?,?)',
        [classId, termId, subjectId, yearId])
      return row.insertId
    },
    async advanceGradebook(gradebookId, version) {
      requireTransaction(db)
      const [result] = await db.execute('UPDATE BANGDIEM SET PhienBan=PhienBan+1 WHERE MaBangDiem=? AND PhienBan=?',
        [gradebookId, version])
      if (result.affectedRows !== 1) throw conflict('Gradebook version changed')
    },
    async writeGrade({ gradebookId, studentId, termId, classId, shortScore, periodScore, finalScore = null, shortScores = null, periodScores = null }) {
      requireTransaction(db)
      await db.execute(`INSERT INTO CTBANGDIEMMON (MaBangDiem,MaHocSinh,MaHocKy,MaLop,Diem15Phut,Diem1Tiet,DiemCuoiKy,CacDiem15Phut,CacDiem1Tiet)
        VALUES (?,?,?,?,?,?,?,?,?) AS incoming ON DUPLICATE KEY UPDATE
        MaLop=incoming.MaLop, MaHocKy=incoming.MaHocKy,
        Diem15Phut=incoming.Diem15Phut, Diem1Tiet=incoming.Diem1Tiet, DiemCuoiKy=incoming.DiemCuoiKy, CacDiem15Phut=incoming.CacDiem15Phut, CacDiem1Tiet=incoming.CacDiem1Tiet`,
      [gradebookId, studentId, termId, classId, scoreDecimal(shortScore), scoreDecimal(periodScore), scoreDecimal(finalScore),
        shortScores && JSON.stringify(shortScores), periodScores && JSON.stringify(periodScores)])
    },
  }
}
