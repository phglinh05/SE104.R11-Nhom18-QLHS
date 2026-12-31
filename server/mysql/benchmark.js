import { performance } from 'node:perf_hooks'
import { localPool } from './local.js'
import { inTransaction } from '../repositories/transaction.js'
import { academicRepository } from '../repositories/academic.js'
import { administrationRepository } from '../repositories/administration.js'
import { reportRepository } from '../repositories/reports.js'

const db = localPool('test', 'migration')
const app = localPool('test', 'app')
const marker = 'TS_BENCH_12_2'

// The SQL prefix is internal and fixed. All fixture values are parameters.
async function batch(cx, prefix, rows) {
  const tuple = '(' + rows[0].map(() => '?').join(',') + ')'
  for (let start = 0; start < rows.length; start += 250) {
    const group = rows.slice(start, start + 250)
    await cx.execute(prefix + group.map(() => tuple).join(','), group.flat())
  }
}

async function prepare() {
  await inTransaction(db, async cx => {
    const [[existing]] = await cx.query('SELECT COUNT(*) AS total FROM NAMHOC WHERE NamBatDau IN (2080,2081)')
    if (existing.total) {
      const [[owned]] = await cx.execute('SELECT COUNT(*) AS total FROM MONHOC WHERE TenMonHoc LIKE ?', [marker + '%'])
      if (existing.total === 2 && owned.total === 10) return
      throw new Error('Benchmark years already occupied by another fixture')
    }
    await batch(cx, 'INSERT INTO NAMHOC (NamBatDau,NgayBatDau,NgayKetThuc) VALUES ',
      [2080, 2081].map(year => [year, `${year}-09-01`, `${year + 1}-06-30`]))
    const [years] = await cx.query('SELECT MaNamHoc,NamBatDau FROM NAMHOC WHERE NamBatDau IN (2080,2081) ORDER BY NamBatDau')
    const [levels] = await cx.query('SELECT MaKhoi FROM KHOI ORDER BY MaKhoi')
    for (const { MaNamHoc, NamBatDau: year } of years) {
      await batch(cx, 'INSERT INTO HOCKY (MaNamHoc,SoKy,NgayBatDau,NgayKetThuc) VALUES ',
        [[MaNamHoc, 1, `${year}-09-01`, `${year}-12-31`], [MaNamHoc, 2, `${year + 1}-01-01`, `${year + 1}-06-30`]])
      await batch(cx, 'INSERT INTO LOP (MaNamHoc,MaKhoi,TenLop) VALUES ',
        Array.from({ length: 75 }, (_, i) => [MaNamHoc, levels[Math.floor(i / 25)].MaKhoi, marker + '_' + i]))
    }
    await batch(cx, 'INSERT INTO MONHOC (TenMonHoc) VALUES ', Array.from({ length: 10 }, (_, i) => [marker + '_M' + i]))
    await batch(cx, 'INSERT INTO HOCSINH (HoTen,GioiTinh,NgaySinh,DiaChi,Email) VALUES ',
      Array.from({ length: 3000 }, (_, i) => [marker + '_S' + i, 'Nam', '2064-01-01', 'Fixture', `bench-s${i}@example.test`]))
    await batch(cx, 'INSERT INTO GIAOVIEN (HoTen,Email) VALUES ',
      Array.from({ length: 200 }, (_, i) => [marker + '_T' + i, `bench-t${i}@example.test`]))
    const [terms] = await cx.query(`SELECT k.MaHocKy,k.MaNamHoc FROM HOCKY k JOIN NAMHOC n ON n.MaNamHoc=k.MaNamHoc WHERE n.NamBatDau IN (2080,2081)`)
    const [students] = await cx.execute('SELECT MaHocSinh FROM HOCSINH WHERE HoTen LIKE ? ORDER BY MaHocSinh', [marker + '%'])
    const [teachers] = await cx.execute('SELECT MaGiaoVien FROM GIAOVIEN WHERE HoTen LIKE ? ORDER BY MaGiaoVien', [marker + '%'])
    const [subjects] = await cx.execute('SELECT MaMonHoc FROM MONHOC WHERE TenMonHoc LIKE ? ORDER BY MaMonHoc', [marker + '%'])
    for (const term of terms) {
      const { MaHocKy: termId, MaNamHoc: yearId } = term
      const [classes] = await cx.execute('SELECT MaLop FROM LOP WHERE MaNamHoc=? ORDER BY MaLop', [yearId])
      await batch(cx, 'INSERT INTO MONHOCKY (MaHocKy,MaMonHoc) VALUES ', subjects.map(s => [termId, s.MaMonHoc]))
      await batch(cx, 'INSERT INTO XEPLOP (MaHocSinh,MaHocKy,MaNamHoc,MaLop) VALUES ',
        students.map((s, i) => [s.MaHocSinh, termId, yearId, classes[Math.floor(i / 40)].MaLop]))
      const boards = classes.flatMap((c, i) => subjects.map((s, j) => [c.MaLop, termId, s.MaMonHoc, yearId, teachers[(i * 10 + j) % 200].MaGiaoVien]))
      await batch(cx, 'INSERT INTO PHANCONGGIANGDAY (MaLop,MaHocKy,MaMonHoc,MaNamHoc,MaGiaoVien) VALUES ', boards)
      await batch(cx, 'INSERT INTO BANGDIEM (MaLop,MaHocKy,MaMonHoc,MaNamHoc) VALUES ', boards.map(row => row.slice(0, 4)))
      await cx.execute(`INSERT INTO CTBANGDIEMMON (MaBangDiem,MaHocSinh,MaHocKy,MaLop)
        SELECT b.MaBangDiem,e.MaHocSinh,e.MaHocKy,e.MaLop
        FROM BANGDIEM b JOIN XEPLOP e ON e.MaLop=b.MaLop AND e.MaHocKy=b.MaHocKy WHERE b.MaHocKy=?`, [termId])
      await cx.execute(`INSERT INTO DIEMTHANHPHAN (MaBangDiem,MaHocSinh,MaLoaiDiem,Lan,Diem)
        SELECT c.MaBangDiem,c.MaHocSinh,l.MaLoaiDiem,1,MOD(c.MaBangDiem*l.ThuTu+c.MaHocSinh,11)
        FROM CTBANGDIEMMON c CROSS JOIN LOAIDIEM l WHERE c.MaHocKy=?`, [termId])
    }
  })
}

function planTables(node, result = []) {
  if (node?.table_name) result.push({ table: node.table_name, access: node.access_type, key: node.key, rows: node.rows_examined_per_scan })
  for (const value of Object.values(node ?? {})) {
    if (value && typeof value === 'object') planTables(value, result)
  }
  return result
}

try {
  await prepare()
  await db.query('ANALYZE TABLE HOCSINH,XEPLOP,BANGDIEM,CTBANGDIEMMON,DIEMTHANHPHAN,PHANCONGGIANGDAY')
  const [[sample]] = await db.query(`SELECT e.MaHocSinh AS studentId,b.MaLop AS classId,b.MaHocKy AS termId,b.MaMonHoc AS subjectId,p.MaGiaoVien AS teacherId
    FROM NAMHOC n JOIN BANGDIEM b ON b.MaNamHoc=n.MaNamHoc
    JOIN XEPLOP e ON e.MaLop=b.MaLop AND e.MaHocKy=b.MaHocKy
    JOIN PHANCONGGIANGDAY p ON p.MaLop=b.MaLop AND p.MaHocKy=b.MaHocKy AND p.MaMonHoc=b.MaMonHoc
    WHERE n.NamBatDau=2080 LIMIT 1`)
  const [[report]] = await db.query('SELECT MaBaoCaoTKMon AS id FROM BAOCAOTKMON ORDER BY MaBaoCaoTKMon DESC LIMIT 1')
  const [[account]] = await db.query('SELECT TenDangNhap AS username FROM TAIKHOAN ORDER BY MaTaiKhoan DESC LIMIT 1')
  const { studentId, classId, termId, subjectId, teacherId } = sample
  const repo = academicRepository(app)
  const operations = {
    studentLookup: () => repo.searchStudents({ prefix: marker }),
    profile: () => repo.findStudent(studentId),
    roster: () => repo.roster(classId, termId),
    teaching: () => repo.teachingSlots(teacherId, termId),
    assignedStudents: () => repo.assignedStudents(teacherId, termId),
    gradebook: () => repo.gradebook(classId, termId, subjectId),
    results: () => repo.results(studentId, termId),
    history: () => repo.enrollmentHistory(studentId),
    ...(report && { snapshot: () => reportRepository(app).readSnapshot('subject', report.id) }),
    ...(account && { account: () => administrationRepository(app).findAccount(account.username) }),
  }
  for (const [name, operation] of Object.entries(operations)) {
    await operation()
    const times = []
    for (let i = 0; i < 30; i++) {
      const start = performance.now()
      await operation()
      times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    console.log(name, 'median/p95 ms', ((times[14] + times[15]) / 2).toFixed(2), times[28].toFixed(2))
  }
  for (const [name, sql, args] of [
    ['roster', 'SELECT MaHocSinh FROM XEPLOP WHERE MaLop=? AND MaHocKy=? ORDER BY MaHocSinh', [classId, termId]],
    ['teaching', 'SELECT MaLop,MaMonHoc FROM PHANCONGGIANGDAY WHERE MaGiaoVien=? AND MaHocKy=? ORDER BY MaLop,MaMonHoc', [teacherId, termId]],
    ['gradebook', 'SELECT d.MaHocSinh,d.MaLoaiDiem,d.Lan,d.Diem FROM BANGDIEM b JOIN DIEMTHANHPHAN d ON d.MaBangDiem=b.MaBangDiem WHERE b.MaLop=? AND b.MaHocKy=? AND b.MaMonHoc=?', [classId, termId, subjectId]],
    ['history', 'SELECT MaHocKy,MaLop FROM XEPLOP WHERE MaHocSinh=?', [studentId]],
  ]) {
    const [[plan]] = await db.execute('EXPLAIN FORMAT=JSON ' + sql, args)
    console.log(name, JSON.stringify(planTables(JSON.parse(plan.EXPLAIN))))
  }
} finally {
  await Promise.all([app.end(), db.end()])
}
