import { appendAudit } from './audit.js'
import { conflict, requireTransaction } from './transaction.js'

const accountColumns = 'MaTaiKhoan,TenDangNhap,Email,VaiTro,HoTenAdmin,MaHocSinh,MaGiaoVien,BiKhoa,PhienBan'
const policyColumns = 'TuoiToiThieu,TuoiToiDa,SiSoToiDa,DiemDatMon,DiemDatHocKy,PhienBan'

export function administrationRepository(db) {
  async function first(sql, values = []) {
    const [[row]] = await db.execute(sql, values)
    return row ?? null
  }
  async function conditional(sql, values) {
    requireTransaction(db)
    const [result] = await db.execute(sql, values)
    if (result.affectedRows !== 1) throw conflict('Record version changed')
  }
  function lockTeaching({ classId, termId, subjectId }) {
    requireTransaction(db)
    return first('SELECT MaGiaoVien,PhienBan FROM PHANCONGGIANGDAY WHERE MaLop=? AND MaHocKy=? AND MaMonHoc=? FOR UPDATE',
      [classId, termId, subjectId])
  }
  function lockHomeroom(classId) {
    requireTransaction(db)
    return first('SELECT MaGiaoVien,PhienBan FROM PHANCONGCHUNHIEM WHERE MaLop=? FOR UPDATE', [classId])
  }

  return {
    findAccount(username) {
      return first(`SELECT ${accountColumns} FROM TAIKHOAN WHERE TenDangNhapChuan=?`, [username.trim().toLowerCase()])
    },
    async accountAddressTaken(username, email) {
      return Boolean(await first('SELECT MaTaiKhoan FROM TAIKHOAN WHERE BINARY TenDangNhapChuan=BINARY ? OR BINARY LOWER(TRIM(Email))=BINARY ? LIMIT 1',
        [username, email]))
    },
    findAccountById(id, lock = false) {
      if (lock) requireTransaction(db)
      return first(`SELECT ${accountColumns} FROM TAIKHOAN WHERE MaTaiKhoan=?${lock ? ' FOR SHARE' : ''}`, [id])
    },
    async insertLockedAccount({ username, role, studentId, teacherId, adminName, email }) {
      requireTransaction(db)
      const [result] = await db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,HoTenAdmin,MaHocSinh,MaGiaoVien,BiKhoa)
        VALUES (?,?,?,?,?,?,1)`, [username, email, role, adminName, studentId, teacherId])
      return result.insertId
    },
    findTeacher(id, lock = false) {
      if (lock) requireTransaction(db)
      return first('SELECT MaGiaoVien,HoTen,Email,HoatDong,PhienBan FROM GIAOVIEN WHERE MaGiaoVien=?' + (lock ? ' FOR SHARE' : ''), [id])
    },
    findSubject(id, lock = false) {
      if (lock) requireTransaction(db)
      return first('SELECT MaMonHoc,TenMonHoc,HoatDong,PhienBan FROM MONHOC WHERE MaMonHoc=?' + (lock ? ' FOR SHARE' : ''), [id])
    },
    async insertSubject(name) {
      requireTransaction(db)
      const [result] = await db.execute('INSERT INTO MONHOC (TenMonHoc) VALUES (?)', [name])
      return result.insertId
    },
    updateSubject({ id, version, name, active }) {
      return conditional('UPDATE MONHOC SET TenMonHoc=?,HoatDong=?,PhienBan=PhienBan+1 WHERE MaMonHoc=? AND PhienBan=?',
        [name, active, id, version])
    },
    subjectInTerm(termId, subjectId, lock = false) {
      if (lock) requireTransaction(db)
      return first(`SELECT MaMonHoc,TinhVaoTongKet FROM MONHOCKY WHERE MaHocKy=? AND MaMonHoc=?${lock ? ' FOR SHARE' : ''}`,
        [termId, subjectId])
    },
    async homeroomClasses(teacherId, yearId) {
      const [rows] = await db.execute(`SELECT p.MaLop,l.TenLop FROM PHANCONGCHUNHIEM p JOIN LOP l USING (MaLop)
        WHERE p.MaNamHoc=? AND p.MaGiaoVien=? ORDER BY p.MaLop`, [yearId, teacherId])
      return rows
    },
    teachingForClass(classId, termId) {
      return db.execute(`SELECT p.MaMonHoc,m.TenMonHoc,g.HoTen FROM PHANCONGGIANGDAY p
        JOIN GIAOVIEN g USING (MaGiaoVien) JOIN MONHOC m USING (MaMonHoc)
        WHERE p.MaLop=? AND p.MaHocKy=? ORDER BY p.MaMonHoc`, [classId, termId]).then(([rows]) => rows)
    },
    classHomeroom(classId) {
      return first('SELECT g.HoTen FROM PHANCONGCHUNHIEM p JOIN GIAOVIEN g USING (MaGiaoVien) WHERE p.MaLop=?', [classId])
    },
    async insertTeacher({ name, email }) {
      const [result] = await db.execute('INSERT INTO GIAOVIEN (HoTen,Email) VALUES (?,?)', [name, email])
      return result.insertId
    },
    async updateTeacher({ id, version, name, email, active }) {
      await conditional('UPDATE GIAOVIEN SET HoTen=?,Email=?,HoatDong=?,PhienBan=PhienBan+1 WHERE MaGiaoVien=? AND PhienBan=?',
        [name, email, active, id, version])
    },
    currentPolicy(lock = '') {
      if (lock) requireTransaction(db)
      const suffix = lock === 'exclusive' ? ' FOR UPDATE' : lock === 'shared' ? ' FOR SHARE' : ''
      return first(`SELECT ${policyColumns} FROM THAMSO WHERE Id=1${suffix}`)
    },
    async lockAdminInvariant() {
      requireTransaction(db)
      const policy = await first('SELECT Id FROM THAMSO WHERE Id=1 FOR UPDATE')
      if (!policy) throw conflict('Configuration row is missing')
      const [rows] = await db.execute("SELECT MaTaiKhoan FROM TAIKHOAN WHERE VaiTro='ADMIN' AND BiKhoa=0 ORDER BY MaTaiKhoan FOR UPDATE")
      return rows
    },
    setAccountLocked(id, version, locked) {
      return conditional('UPDATE TAIKHOAN SET BiKhoa=?,PhienBan=PhienBan+1 WHERE MaTaiKhoan=? AND PhienBan=?', [locked, id, version])
    },
    // User app chỉ được ghi PasswordHash, không đọc lại được.
    async updateOwnName(actor, name) {
      requireTransaction(db)
      if (actor.role === 'ADMIN') {
        await db.execute('UPDATE TAIKHOAN SET HoTenAdmin=?,PhienBan=PhienBan+1 WHERE MaTaiKhoan=?', [name, actor.accountId])
      } else if (actor.role === 'TEACHER') {
        await db.execute('UPDATE GIAOVIEN SET HoTen=?,PhienBan=PhienBan+1 WHERE MaGiaoVien=?', [name, actor.profileId])
      } else {
        await db.execute('UPDATE HOCSINH SET HoTen=?,PhienBan=PhienBan+1 WHERE MaHocSinh=?', [name, actor.profileId])
      }
    },
    setPassword(id, version, hash, locked) {
      return conditional('UPDATE TAIKHOAN SET PasswordHash=?,BiKhoa=?,PhienBan=PhienBan+1 WHERE MaTaiKhoan=? AND PhienBan=?',
        [hash, locked, id, version])
    },
    updatePolicy(version, { minAge, maxAge, capacity, subjectPass, semesterPass }) {
      return conditional(`UPDATE THAMSO SET TuoiToiThieu=?,TuoiToiDa=?,SiSoToiDa=?,DiemDatMon=?,DiemDatHocKy=?,PhienBan=PhienBan+1
        WHERE Id=1 AND PhienBan=?`, [minAge, maxAge, capacity, subjectPass, semesterPass, version])
    },
    async insertHomeroom({ classId, yearId, teacherId }) {
      requireTransaction(db)
      await db.execute('INSERT INTO PHANCONGCHUNHIEM (MaLop,MaNamHoc,MaGiaoVien) VALUES (?,?,?)', [classId, yearId, teacherId])
    },
    async insertTeaching({ classId, termId, subjectId, yearId, teacherId }) {
      requireTransaction(db)
      await db.execute('INSERT INTO PHANCONGGIANGDAY (MaLop,MaHocKy,MaMonHoc,MaNamHoc,MaGiaoVien) VALUES (?,?,?,?,?)',
        [classId, termId, subjectId, yearId, teacherId])
    },
    lockTeaching,
    async replaceTeaching({ classId, termId, subjectId, teacherId, version, actorId }) {
      const previous = await lockTeaching({ classId, termId, subjectId })
      await conditional(`UPDATE PHANCONGGIANGDAY SET MaGiaoVien=?,PhienBan=PhienBan+1
        WHERE MaLop=? AND MaHocKy=? AND MaMonHoc=? AND PhienBan=?`, [teacherId, classId, termId, subjectId, version])
      await appendAudit(db, { actorId, action: teacherId === null ? 'unassign' : 'assign', resource: 'teaching',
        resourceId: [classId, termId, subjectId].join(':'), before: { teacherId: previous.MaGiaoVien }, after: { teacherId } })
    },
    lockHomeroom,
    async replaceHomeroom({ classId, teacherId, version, actorId }) {
      const previous = await lockHomeroom(classId)
      await conditional('UPDATE PHANCONGCHUNHIEM SET MaGiaoVien=?,PhienBan=PhienBan+1 WHERE MaLop=? AND PhienBan=?',
        [teacherId, classId, version])
      await appendAudit(db, { actorId, action: teacherId === null ? 'unassign' : 'assign', resource: 'homeroom',
        resourceId: classId, before: { teacherId: previous.MaGiaoVien }, after: { teacherId } })
    },
  }
}
