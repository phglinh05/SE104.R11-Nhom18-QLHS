import { stillStudying } from './academic.js'
import { conflict, requireTransaction } from './transaction.js'

// DAL cho năm học, xét lên lớp, chuyển lớp và xóa lớp/môn.
const marks = values => values.map(() => '?').join(',')

export function schoolYearRepository(db) {
  async function all(sql, values = []) {
    const [rows] = await db.execute(sql, values)
    return rows
  }
  async function write(sql, values) {
    requireTransaction(db)
    const [result] = await db.execute(sql, values)
    return result
  }

  return {
    async insertYear({ startYear, start, end }) {
      return (await write('INSERT INTO NAMHOC (NamBatDau,NgayBatDau,NgayKetThuc) VALUES (?,?,?)', [startYear, start, end])).insertId
    },
    async insertTerm({ yearId, number, start, end }) {
      return (await write('INSERT INTO HOCKY (MaNamHoc,SoKy,NgayBatDau,NgayKetThuc) VALUES (?,?,?,?)', [yearId, number, start, end])).insertId
    },
    offerActiveSubjects(termId) {
      return write('INSERT INTO MONHOCKY (MaHocKy,MaMonHoc) SELECT ?,MaMonHoc FROM MONHOC WHERE HoatDong=1', [termId])
    },
    copyClasses(fromYearId, yearId) {
      return write('INSERT INTO LOP (MaKhoi,MaNamHoc,TenLop) SELECT MaKhoi,?,TenLop FROM LOP WHERE MaNamHoc=? AND HoatDong=1',
        [yearId, fromYearId])
    },

    // Các học kỳ chưa chốt và chưa kết thúc: thay đổi môn chỉ tác động lên những kỳ này.
    unfinishedTerms(day) {
      return all('SELECT MaHocKy FROM HOCKY WHERE DaChot=0 AND NgayKetThuc>=? ORDER BY MaHocKy', [day])
    },
    countSubject(termId, subjectId) {
      return write(`INSERT INTO MONHOCKY (MaHocKy,MaMonHoc,TinhVaoTongKet) VALUES (?,?,1)
        ON DUPLICATE KEY UPDATE TinhVaoTongKet=1`, [termId, subjectId])
    },
    dropSubject(termId, subjectId) {
      return write('UPDATE MONHOCKY SET TinhVaoTongKet=0 WHERE MaHocKy=? AND MaMonHoc=?', [termId, subjectId])
    },
    async hasClassLargerThan(capacity, day) {
      return (await all(`SELECT e.MaLop FROM XEPLOP e JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh WHERE ${stillStudying} AND k.DaChot=0 AND k.NgayKetThuc>=? GROUP BY e.MaLop,e.MaHocKy HAVING COUNT(*)>? LIMIT 1`, [day, capacity])).length > 0
    },

    // Năm học gần nhất trước năm `startYear` mà học sinh có xếp lớp
    latestYears(startYear, studentIds) {
      if (studentIds?.length === 0) return []
      return all(`SELECT e.MaHocSinh,MAX(n.NamBatDau) AS NamBatDau FROM XEPLOP e JOIN NAMHOC n ON n.MaNamHoc=e.MaNamHoc
        WHERE n.NamBatDau<?${studentIds ? ` AND e.MaHocSinh IN (${marks(studentIds)})` : ''} GROUP BY e.MaHocSinh`,
      [startYear, ...(studentIds ?? [])])
    },
    yearGrades(yearId, studentIds) {
      return all(`SELECT e.MaHocSinh,e.MaHocKy,e.MaLop,l.TenLop,k.TenKhoi,s.MaMonHoc,d.Diem15Phut,d.Diem1Tiet,d.DiemCuoiKy,d.CacDiem15Phut,d.CacDiem1Tiet
        FROM XEPLOP e JOIN LOP l ON l.MaLop=e.MaLop JOIN KHOI k ON k.MaKhoi=l.MaKhoi
        LEFT JOIN MONHOCKY s ON s.MaHocKy=e.MaHocKy AND s.TinhVaoTongKet=1
        LEFT JOIN BANGDIEM b ON b.MaLop=e.MaLop AND b.MaHocKy=e.MaHocKy AND b.MaMonHoc=s.MaMonHoc
        LEFT JOIN CTBANGDIEMMON d ON d.MaBangDiem=b.MaBangDiem AND d.MaHocSinh=e.MaHocSinh
        WHERE e.MaNamHoc=? AND e.MaHocSinh IN (${marks(studentIds)}) ORDER BY e.MaHocSinh,e.MaHocKy,s.MaMonHoc`, [yearId, ...studentIds])
    },

    studentGrades(studentId, termId) {
      return all(`SELECT d.MaBangDiem,b.MaMonHoc,b.PhienBan,d.Diem15Phut,d.Diem1Tiet,d.DiemCuoiKy,d.CacDiem15Phut,d.CacDiem1Tiet FROM CTBANGDIEMMON d
        JOIN BANGDIEM b ON b.MaBangDiem=d.MaBangDiem WHERE d.MaHocSinh=? AND d.MaHocKy=? ORDER BY b.MaMonHoc`, [studentId, termId])
    },
    removeStudentGrades(studentId, termId) {
      return write('DELETE FROM CTBANGDIEMMON WHERE MaHocSinh=? AND MaHocKy=?', [studentId, termId])
    },
    moveEnrollment({ studentId, termId, classId }) {
      return write('UPDATE XEPLOP SET MaLop=?,XepLuc=UTC_TIMESTAMP(6) WHERE MaHocSinh=? AND MaHocKy=?', [classId, studentId, termId])
    },

    async setLeave({ studentId, version, day, reason, note }) {
      const result = await write(`UPDATE HOCSINH SET NgayNghi=?,LyDoNghi=?,GhiChuNghi=?,PhienBan=PhienBan+1
        WHERE MaHocSinh=? AND PhienBan=?`, [day, reason, note, studentId, version])
      if (result.affectedRows !== 1) throw conflict('Student version changed')
    },
    async inClosedTermAfter(studentId, day) {
      return (await all(`SELECT 1 FROM XEPLOP e JOIN HOCKY k ON k.MaHocKy=e.MaHocKy
        WHERE e.MaHocSinh=? AND k.DaChot=1 AND LEAST(k.NgayKetThuc,COALESCE(k.NgayChot,k.NgayKetThuc))>=? LIMIT 1`, [studentId, day])).length > 0
    },
    async setGraduation({ studentId, version, day }) {
      const result = await write('UPDATE HOCSINH SET NgayTotNghiep=?,PhienBan=PhienBan+1 WHERE MaHocSinh=? AND PhienBan=?',
        [day, studentId, version])
      if (result.affectedRows !== 1) throw conflict('Student version changed')
    },
    // Số năm mỗi học sinh đã học ở từng khối, tính tới năm học `startYear`; từ 2 năm trở lên là có ở lại lớp.
    levelYears(startYear) {
      return all(`SELECT e.MaHocSinh,k.TenKhoi,COUNT(DISTINCT e.MaNamHoc) AS SoNam FROM XEPLOP e
        JOIN NAMHOC n ON n.MaNamHoc=e.MaNamHoc JOIN LOP l ON l.MaLop=e.MaLop JOIN KHOI k ON k.MaKhoi=l.MaKhoi
        WHERE n.NamBatDau<=? GROUP BY e.MaHocSinh,k.TenKhoi`, [startYear])
    },

    // Chốt học kỳ: giữ lại điểm đạt đang áp dụng để đổi quy định về sau không làm đổi kết quả cũ.
    async closeTerm(termId, policy, day) {
      const result = await write(`UPDATE HOCKY SET DaChot=1,NguongMonKhiChot=?,NguongKyKhiChot=?,PhienBanThamSoKhiChot=?,NgayChot=?
        WHERE MaHocKy=? AND DaChot=0`, [policy.DiemDatMon, policy.DiemDatHocKy, policy.PhienBan, day, termId])
      if (result.affectedRows !== 1) throw conflict('Term state changed')
    },
    async reopenTerm(termId) {
      const result = await write(`UPDATE HOCKY SET DaChot=0,NguongMonKhiChot=NULL,NguongKyKhiChot=NULL,PhienBanThamSoKhiChot=NULL,NgayChot=NULL
        WHERE MaHocKy=? AND DaChot=1`, [termId])
      if (result.affectedRows !== 1) throw conflict('Term state changed')
    },
    // Kết quả của năm học đã được dùng để phân lớp năm sau hoặc xác nhận tốt nghiệp chưa.
    async yearResultsUsed(yearId, startYear) {
      const [row] = await all(`SELECT
        EXISTS(SELECT 1 FROM XEPLOP e JOIN XEPLOP s ON s.MaHocSinh=e.MaHocSinh JOIN NAMHOC n ON n.MaNamHoc=s.MaNamHoc
          WHERE e.MaNamHoc=? AND n.NamBatDau>?) AS placed,
        EXISTS(SELECT 1 FROM XEPLOP e JOIN HOCSINH h ON h.MaHocSinh=e.MaHocSinh
          WHERE e.MaNamHoc=? AND h.NgayTotNghiep IS NOT NULL) AS graduated`, [yearId, startYear, yearId])
      return row
    },
    async studentAccount(studentId) {
      return (await all('SELECT MaTaiKhoan,BiKhoa,PhienBan FROM TAIKHOAN WHERE MaHocSinh=? FOR SHARE', [studentId]))[0] ?? null
    },

    async classUsage(classId) {
      const [row] = await all(`SELECT EXISTS(SELECT 1 FROM XEPLOP WHERE MaLop=?) AS students,
        (EXISTS(SELECT 1 FROM CTBAOCAOTKMON WHERE MaLop=?) OR EXISTS(SELECT 1 FROM CTBAOCAOTKHOCKY WHERE MaLop=?)) AS reports`,
      [classId, classId, classId])
      return row
    },
    async deleteClass(classId, version) {
      for (const table of ['BANGDIEM', 'QUYENGIAOVIEN', 'PHANCONGGIANGDAY', 'PHANCONGCHUNHIEM']) await write(`DELETE FROM ${table} WHERE MaLop=?`, [classId])
      if ((await write('DELETE FROM LOP WHERE MaLop=? AND PhienBan=?', [classId, version])).affectedRows !== 1) throw conflict('Class version changed')
    },
    async subjectUsage(subjectId) {
      const [row] = await all(`SELECT EXISTS(SELECT 1 FROM CTBANGDIEMMON d JOIN BANGDIEM b ON b.MaBangDiem=d.MaBangDiem
          WHERE b.MaMonHoc=? AND (d.Diem15Phut IS NOT NULL OR d.Diem1Tiet IS NOT NULL OR d.DiemCuoiKy IS NOT NULL)) AS grades,
        EXISTS(SELECT 1 FROM BAOCAOTKMON WHERE MaMonHoc=?) AS reports,
        EXISTS(SELECT 1 FROM MONHOCKY s JOIN HOCKY k ON k.MaHocKy=s.MaHocKy WHERE s.MaMonHoc=? AND k.DaChot=1) AS closed`,
      [subjectId, subjectId, subjectId])
      return row
    },
    async deleteSubject(subjectId, version) {
      await write('DELETE FROM CTBANGDIEMMON WHERE MaBangDiem IN (SELECT MaBangDiem FROM BANGDIEM WHERE MaMonHoc=?)', [subjectId])
      for (const table of ['BANGDIEM', 'QUYENGIAOVIEN', 'PHANCONGGIANGDAY', 'MONHOCKY']) await write(`DELETE FROM ${table} WHERE MaMonHoc=?`, [subjectId])
      if ((await write('DELETE FROM MONHOC WHERE MaMonHoc=? AND PhienBan=?', [subjectId, version])).affectedRows !== 1) throw conflict('Subject version changed')
    },
  }
}
