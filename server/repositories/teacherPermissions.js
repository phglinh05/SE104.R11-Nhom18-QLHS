import { requireTransaction } from './transaction.js'

// DAL cho quyền bổ sung: Admin cấp thêm cho giáo viên ngoài phân công giảng dạy và chủ nhiệm.
const columns = 'MaQuyen,MaGiaoVien,MaLop,MaHocKy,MaMonHoc,LoaiQuyen'

export function teacherPermissionRepository(db) {
  async function first(sql, values) {
    requireTransaction(db)
    const [[row]] = await db.execute(sql, values)
    return row ?? null
  }
  return {
    async ofTeacher(teacherId, termId) {
      const [rows] = await db.execute(`SELECT q.MaQuyen,q.MaLop,q.MaHocKy,q.MaMonHoc,q.LoaiQuyen,l.TenLop,m.TenMonHoc FROM QUYENGIAOVIEN q
        JOIN LOP l ON l.MaLop=q.MaLop LEFT JOIN MONHOC m ON m.MaMonHoc=q.MaMonHoc
        WHERE q.MaGiaoVien=? AND q.MaHocKy=? ORDER BY q.MaLop,q.KhoaMon`, [teacherId, termId])
      return rows
    },
    async ofYear(yearId) {
      const [rows] = await db.execute(`SELECT ${columns} FROM QUYENGIAOVIEN WHERE MaNamHoc=? ORDER BY MaGiaoVien,MaHocKy,MaLop,KhoaMon`, [yearId])
      return rows
    },
    find(permissionId) {
      return first(`SELECT ${columns} FROM QUYENGIAOVIEN WHERE MaQuyen=?`, [permissionId])
    },
    lockSlot({ teacherId, classId, termId, subjectId }) {
      return first(`SELECT ${columns} FROM QUYENGIAOVIEN WHERE MaGiaoVien=? AND MaHocKy=? AND MaLop=? AND KhoaMon=? FOR UPDATE`,
        [teacherId, termId, classId, subjectId ?? 0])
    },
    async insert({ teacherId, classId, termId, yearId, subjectId, type }) {
      requireTransaction(db)
      await db.execute('INSERT INTO QUYENGIAOVIEN (MaGiaoVien,MaLop,MaHocKy,MaNamHoc,MaMonHoc,LoaiQuyen) VALUES (?,?,?,?,?,?)',
        [teacherId, classId, termId, yearId, subjectId, type])
    },
    async change(permissionId, type) {
      requireTransaction(db)
      await db.execute('UPDATE QUYENGIAOVIEN SET LoaiQuyen=? WHERE MaQuyen=?', [type, permissionId])
    },
    async remove(permissionId) {
      requireTransaction(db)
      await db.execute('DELETE FROM QUYENGIAOVIEN WHERE MaQuyen=?', [permissionId])
    },
  }
}
