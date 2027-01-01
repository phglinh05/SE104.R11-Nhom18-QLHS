import { inTransaction } from '../../repositories/transaction.js'

async function insert(db, sql, values) {
  const [result] = await db.execute(sql, values)
  return result.insertId
}

export async function makeAcademicFixture(pool) {
  return inTransaction(pool, async db => {
    const [[{ next }]] = await db.query('SELECT COALESCE(MAX(NamBatDau)+1,2100) AS next FROM NAMHOC WHERE NamBatDau>=2100')
    const year = Number(next)
    const yearId = await insert(db, 'INSERT INTO NAMHOC (NamBatDau,NgayBatDau,NgayKetThuc) VALUES (?,?,?)',
      [year, year + '-09-01', (year + 1) + '-06-30'])
    function term(number, start, end) {
      return insert(db, 'INSERT INTO HOCKY (MaNamHoc,SoKy,NgayBatDau,NgayKetThuc) VALUES (?,?,?,?)', [yearId, number, start, end])
    }
    const termId = await term(1, year + '-09-01', year + '-12-31')
    const term2 = await term(2, (year + 1) + '-01-01', (year + 1) + '-06-30')
    // Hai kỳ của năm mẫu tính theo công thức cũ: 15 phút hệ số 1, 1 tiết hệ số 2, không có điểm cuối kỳ
    await db.execute(`INSERT INTO LOAIDIEMHOCKY (MaHocKy,MaLoaiDiem,SoCot,HeSo) SELECT k.MaHocKy,l.MaLoaiDiem,IF(l.MaLoaiDiem='CUOIKY',0,1),l.HeSo
      FROM HOCKY k CROSS JOIN LOAIDIEM l WHERE k.MaHocKy IN (?,?)`, [termId, term2])
    const [[level]] = await db.query("SELECT MaKhoi FROM KHOI WHERE TenKhoi='10'")
    const classId = await insert(db, 'INSERT INTO LOP (MaKhoi,MaNamHoc,TenLop) VALUES (?,?,?)', [level.MaKhoi, yearId, '10A1'])
    const otherClass = await insert(db, 'INSERT INTO LOP (MaKhoi,MaNamHoc,TenLop) VALUES (?,?,?)', [level.MaKhoi, yearId, '10A2'])
    const lastClass = await insert(db, 'INSERT INTO LOP (MaKhoi,MaNamHoc,TenLop) VALUES (?,?,?)', [level.MaKhoi, yearId, '10A3'])
    const subjectId = await insert(db, 'INSERT INTO MONHOC (TenMonHoc) VALUES (?)', ['Fixture môn ' + year])
    await db.execute('INSERT INTO MONHOCKY (MaHocKy,MaMonHoc) VALUES (?,?),(?,?)', [termId, subjectId, term2, subjectId])
    const teacher = await insert(db, 'INSERT INTO GIAOVIEN (HoTen,Email) VALUES (?,?)', ['GV fixture', 'gv' + year + '@example.test'])
    const replacement = await insert(db, 'INSERT INTO GIAOVIEN (HoTen,Email) VALUES (?,?)', ['GV fixture 2', 'gv2-' + year + '@example.test'])
    const actor = await insert(db, 'INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,HoTenAdmin) VALUES (?,?,?,?)',
      ['test-admin-' + year, 'admin' + year + '@example.test', 'ADMIN', 'Admin fixture'])
    const [[{ SiSoToiDa }]] = await db.query('SELECT SiSoToiDa FROM THAMSO WHERE Id=1')
    if (SiSoToiDa !== 40) throw new Error('Fixture expects an isolated test schema with default capacity')
    const students = []
    for (let i = 0; i < 43; i++) {
      students.push(await insert(db, `INSERT INTO HOCSINH (HoTen,GioiTinh,NgaySinh,DiaChi,Email)
        VALUES (?,'Nam','2084-03-01','Fixture',?)`, ['HS fixture ' + year + '-' + i, 'hs' + year + '-' + i + '@example.test']))
    }
    for (const studentId of students.slice(4)) {
      await db.execute('INSERT INTO XEPLOP (MaHocSinh,MaHocKy,MaNamHoc,MaLop) VALUES (?,?,?,?)',
        [studentId, termId, yearId, lastClass])
    }
    return { year, yearId, termId, term2, classId, otherClass, lastClass, subjectId, teacher, replacement, actor, students }
  })
}
