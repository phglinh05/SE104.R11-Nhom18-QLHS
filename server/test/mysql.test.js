import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { localPool } from '../mysql/local.js'
import { migrate } from '../mysql/migrate.js'
import { academicRepository } from '../repositories/academic.js'
import { administrationRepository } from '../repositories/administration.js'
import { appendAudit } from '../repositories/audit.js'
import { reportRepository } from '../repositories/reports.js'
import { scoreDecimal } from '../repositories/scores.js'
import { conflict, databaseErrorKind, inTransaction } from '../repositories/transaction.js'
import { makeAcademicFixture } from './fixtures/academic.js'

test('exact grade inputs keep zero distinct from null and reject excess scale', () => {
  assert.equal(scoreDecimal(null), null)
  for (const value of ['0', '0.00', '4.99', '10.00']) assert.equal(scoreDecimal(value), value)
  for (const value of ['10.01', '1.234', '-1', '', 0, undefined]) assert.throws(() => scoreDecimal(value), RangeError)
})

test('MySQL 8.4 DAL acceptance', { skip: !process.env.TS_MYSQL_TEST_PASSWORD }, async t => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  let fixture
  try {
    await t.test('migration history, seed, least privilege and real server', async () => {
      const status = await migrate(db, 'tssis_test')
      assert.match(status.version, /^8\.4\./u)
      assert.equal(status.applied, 0)
      const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()')
      assert.equal(total, 25)
      assert.equal((await administrationRepository(app).currentPolicy()).DiemDatMon, '5.00')
      await assert.rejects(app.query('SELECT PasswordHash FROM TAIKHOAN'), { code: 'ER_COLUMNACCESS_DENIED_ERROR' })
      await assert.rejects(app.query('DELETE FROM NHATKYNGHIEPVU WHERE 1=0'), { code: 'ER_TABLEACCESS_DENIED_ERROR' })
      await assert.rejects(app.query('UPDATE BAOCAOTKMON SET NhanHocKy=NhanHocKy WHERE 1=0'), { code: 'ER_TABLEACCESS_DENIED_ERROR' })
    })
    fixture = await makeAcademicFixture(db)
    const { year, yearId, termId, term2, classId, otherClass, lastClass, subjectId, teacher, replacement, actor, students } = fixture
    const [studentId, outsider, one, two] = students
    const slot = { classId, yearId, termId, subjectId }
    const grade = { studentId, classId, termId, scores: { '15PHUT': ['0.00'], '1TIET': [null] } }
    let gradebookId
    await t.test('FK context, unique roster, stable identity and contained grades', async () => {
      await inTransaction(app, async cx => {
        const repo = academicRepository(cx)
        await repo.addEnrollment({ studentId, classId, termId, yearId })
        await repo.addEnrollment({ studentId, classId: otherClass, termId: term2, yearId })
        gradebookId = await repo.insertGradebook(slot)
        await repo.writeGrade({ ...grade, gradebookId })
      })
      const repo = academicRepository(app)
      assert.equal((await repo.findStudent(studentId)).NgaySinh, '2084-03-01')
      assert.deepEqual((await repo.enrollmentHistory(studentId)).map(row => row.MaLop), [otherClass, classId])
      assert.equal((await repo.results(studentId, termId))[0].Diem['15PHUT'][0], '0.00')
      assert.equal((await repo.results(studentId, termId))[0].Diem['1TIET'], undefined)
      await assert.rejects(inTransaction(app, cx => academicRepository(cx).addEnrollment({ studentId, classId: otherClass, termId, yearId })), { code: 'ER_DUP_ENTRY' })
      await assert.rejects(inTransaction(app, cx => academicRepository(cx).writeGrade({ ...grade, gradebookId, studentId: outsider })), { code: 'ER_NO_REFERENCED_ROW_2' })
      await assert.rejects(inTransaction(app, cx => academicRepository(cx).writeGrade({ ...grade, gradebookId, classId: otherClass })), { code: 'ER_NO_REFERENCED_ROW_2' })
      await assert.rejects(app.execute('INSERT INTO DIEMTHANHPHAN (MaBangDiem,MaHocSinh,MaLoaiDiem,Lan,Diem) VALUES (?,?,?,2,10.01)', [gradebookId, studentId, '15PHUT']), { code: 'ER_CHECK_CONSTRAINT_VIOLATED' })
      await assert.rejects(inTransaction(app, cx => academicRepository(cx).insertGradebook(slot)), { code: 'ER_DUP_ENTRY' })
      const nextYearId = await inTransaction(db, async cx => {
        const [result] = await cx.execute('INSERT INTO NAMHOC (NamBatDau,NgayBatDau,NgayKetThuc) VALUES (?,?,?)',
          [year + 1, (year + 1) + '-09-01', (year + 2) + '-06-30'])
        return result.insertId
      })
      await assert.rejects(inTransaction(app, cx => academicRepository(cx).addEnrollment({ studentId: outsider, classId, termId, yearId: nextYearId })), { code: 'ER_NO_REFERENCED_ROW_2' })
      const next = await inTransaction(db, async cx => {
        const [newClass] = await cx.execute(
          "INSERT INTO LOP (MaKhoi,MaNamHoc,TenLop) SELECT MaKhoi,?, '10A1' FROM LOP WHERE MaLop=?", [nextYearId, classId],
        )
        const [newTerm] = await cx.execute('INSERT INTO HOCKY (MaNamHoc,SoKy,NgayBatDau,NgayKetThuc) VALUES (?,1,?,?)',
          [nextYearId, (year + 1) + '-09-01', (year + 1) + '-12-31'])
        return { classId: newClass.insertId, termId: newTerm.insertId }
      })
      await inTransaction(app, cx => academicRepository(cx).addEnrollment({ ...next, studentId, yearId: nextYearId }))
      assert.deepEqual((await repo.enrollmentHistory(studentId)).map(row => row.MaLop), [next.classId, otherClass, classId])
    })
    await t.test('capacity race and grade version race', async () => {
      const enroll = id => inTransaction(app, async cx => {
        const repo = academicRepository(cx)
        const context = await repo.lockClassTerm(lastClass, termId)
        if (context.rosterCount >= context.SiSoToiDa) throw conflict('Class full')
        await repo.lockStudent(id)
        await repo.addEnrollment({ studentId: id, classId: lastClass, termId, yearId })
      })
      const attempts = await Promise.allSettled([enroll(one), enroll(two)])
      assert.equal(attempts.filter(result => result.status === 'fulfilled').length, 1)
      assert.equal(databaseErrorKind(attempts.find(result => result.status === 'rejected').reason), 'conflict')
      assert.equal((await academicRepository(app).roster(lastClass, termId)).length, 40)
      const update = value => inTransaction(app, async cx => {
        const repo = academicRepository(cx)
        await repo.advanceGradebook(gradebookId, 1)
        await repo.writeGrade({ ...grade, gradebookId, scores: { ...grade.scores, '1TIET': [value] } })
      })
      const changes = await Promise.allSettled([update('9.00'), update('10.00')])
      assert.equal(changes.filter(result => result.status === 'fulfilled').length, 1)
      assert.equal(databaseErrorKind(changes.find(result => result.status === 'rejected').reason), 'conflict')
    })
    await t.test('assignment replacement is versioned and audited', async () => {
      await inTransaction(app, async cx => {
        const repo = administrationRepository(cx)
        await repo.insertTeaching({ ...slot, teacherId: teacher })
        await repo.insertHomeroom({ classId, yearId, teacherId: teacher })
      })
      await assert.rejects(inTransaction(app, cx => administrationRepository(cx).insertHomeroom({ classId: otherClass, yearId, teacherId: teacher })),
        { code: 'ER_DUP_ENTRY' })
      const change = teacherId => inTransaction(app, cx => administrationRepository(cx).replaceTeaching({ ...slot, teacherId, version: 1, actorId: actor }))
      const updates = await Promise.allSettled([change(replacement), change(null)])
      assert.equal(updates.filter(result => result.status === 'fulfilled').length, 1)
      const [[entry]] = await db.execute("SELECT Truoc,Sau FROM NHATKYNGHIEPVU WHERE LoaiTaiNguyen='teaching' AND KhoaTaiNguyen=?", [classId + ':' + termId + ':' + subjectId])
      assert.equal(entry.Truoc.teacherId, teacher)
      assert.ok([replacement, null].includes(entry.Sau.teacherId))
      await assert.rejects(inTransaction(app, cx => appendAudit(cx, {
        action: 'update', resource: 'account', resourceId: actor, after: { PasswordHash: 'not-allowed' },
      })), TypeError)
    })
    await t.test('snapshots are atomic, stable and idempotent across retries', async () => {
      const header = { yearId, termId, actorId: actor, subjectId, subjectName: 'Tên khi lập',
        yearLabel: year + '–' + (year + 1), termLabel: 'Học kỳ I', levelLabel: null,
        subjectPass: '5.00', semesterPass: '5.00', formulaVersion: 'fixture-v1', key: 'subject-check',
        fingerprint: createHash('sha256').update('isolated payload').digest() }
      const rows = [{ classId, className: '10A1', level: '10', size: 1, passed: 1, missing: 0, passRate: '100.00' }]
      const create = (payload, details) => inTransaction(app, cx => reportRepository(cx).insertSnapshot('subject', payload, details), { retries: 2 })
      const bad = { ...header, key: 'failed-report' }
      await assert.rejects(create(bad, [...rows, { ...rows[0], classId: otherClass, passed: 2 }]), { code: 'ER_CHECK_CONSTRAINT_VIOLATED' })
      const [[{ count }]] = await db.execute('SELECT COUNT(*) AS count FROM BAOCAOTKMON WHERE NguoiLap=? AND KhoaYeuCau=?', [actor, bad.key])
      assert.equal(count, 0)
      const snapshots = await Promise.all([create(header, rows), create(header, rows)])
      const reportId = snapshots[0].id
      assert.equal(reportId, snapshots[1].id)
      assert.equal(snapshots.filter(row => row.created).length, 1)
      await assert.rejects(create({ ...header, fingerprint: Buffer.alloc(32) }, rows), { code: 'DB_CONFLICT' })
      await db.execute('UPDATE MONHOC SET HoatDong=0 WHERE MaMonHoc=?', [subjectId])
      await db.execute("UPDATE LOP SET TenLop='10A1 đổi tên' WHERE MaLop=?", [classId])
      const report = await reportRepository(app).readSnapshot('subject', reportId, [classId])
      assert.equal(report.header.TenMonSnapshot, header.subjectName)
      assert.equal(report.header.DiemDatMon, '5.00')
      assert.equal(report.rows[0].TenLopSnapshot, '10A1')
      assert.equal(await reportRepository(app).readSnapshot('subject', reportId, [otherClass]), null)
      const listed = await reportRepository(app).listSnapshots('subject', { termId, subjectId, classIds: [classId] })
      assert.deepEqual(listed.map(row => row.id), [reportId])
      assert.equal((await academicRepository(app).results(studentId, termId))[0].Diem['15PHUT'][0], '0.00')
      await assert.rejects(create({ ...header, key: 'invalid-rate' }, [{ ...rows[0], passRate: '0.00' }]), { code: 'ER_CHECK_CONSTRAINT_VIOLATED' })
      assert.equal((await create({ ...header, key: 'empty-class' },
        [{ ...rows[0], classId: otherClass, size: 0, passed: 0, passRate: null }])).created, true)
      const semester = await inTransaction(app, cx => reportRepository(cx).insertSnapshot('semester',
        { ...header, key: 'semester-check', subjects: [{ id: subjectId, name: header.subjectName }] }, rows))
      assert.deepEqual((await reportRepository(app).readSnapshot('semester', semester.id)).header.DanhMucMonSnapshot,
        [{ id: subjectId, name: header.subjectName }])
      assert.equal(Object.hasOwn((await reportRepository(app).readSnapshot('semester', semester.id, [classId])).header,
        'DanhMucMonSnapshot'), false)
    })
    await t.test('account link checks and lock timeout release', async () => {
      await assert.rejects(db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,MaHocSinh)
        VALUES (?,?,'TEACHER',?)`, ['bad-role-' + year, 'bad-' + year + '@example.test', studentId]), { code: 'ER_CHECK_CONSTRAINT_VIOLATED' })
      const blocker = await app.getConnection()
      try {
        await blocker.beginTransaction()
        await blocker.execute('SELECT MaLop FROM LOP WHERE MaLop=? FOR UPDATE', [classId])
        await assert.rejects(inTransaction(app, async cx => {
          await cx.query('SET SESSION innodb_lock_wait_timeout=1')
          try { await cx.execute('SELECT MaLop FROM LOP WHERE MaLop=? FOR UPDATE', [classId]) }
          finally { await cx.query('SET SESSION innodb_lock_wait_timeout=DEFAULT') }
        }), { code: 'ER_LOCK_WAIT_TIMEOUT' })
      } finally {
        await blocker.rollback()
        blocker.release()
      }
      assert.equal((await academicRepository(app).findStudent(studentId)).MaHocSinh, studentId)
    })
    await t.test('deadlock is reported and both connections remain usable', async () => {
      let arrive
      let waiting = 0
      const barrier = new Promise(resolve => { arrive = resolve })
      const lock = (first, second) => inTransaction(app, async cx => {
        await cx.execute('SELECT MaLop FROM LOP WHERE MaLop=? FOR UPDATE', [first])
        if (++waiting === 2) arrive()
        await barrier
        await cx.execute('SELECT MaLop FROM LOP WHERE MaLop=? FOR UPDATE', [second])
      })
      const outcomes = await Promise.allSettled([lock(classId, otherClass), lock(otherClass, classId)])
      assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1)
      assert.equal(databaseErrorKind(outcomes.find(result => result.status === 'rejected').reason), 'deadlock')
      assert.equal((await academicRepository(app).findStudent(studentId)).MaHocSinh, studentId)
    })
    await t.test('decimal boundary remains exact and old snapshot thresholds stay fixed', async () => {
      await inTransaction(app, async cx => {
        const academics = academicRepository(cx)
        const policies = administrationRepository(cx)
        const previous = await policies.currentPolicy()
        await academics.writeGrade({ ...grade, gradebookId, scores: { '15PHUT': ['4.99'], '1TIET': ['5.00'] } })
        const [result] = await academics.results(studentId, termId)
        const numerator = BigInt(result.Diem['15PHUT'][0].replace('.', '')) + 2n * BigInt(result.Diem['1TIET'][0].replace('.', ''))
        assert.equal(numerator, 1499n)
        assert.ok(numerator < 3n * 500n)
        await policies.updatePolicy(previous.PhienBan, { minAge: previous.TuoiToiThieu, maxAge: previous.TuoiToiDa,
          capacity: previous.SiSoToiDa, subjectPass: '8.00', semesterPass: previous.DiemDatHocKy, minScore: previous.DiemToiThieu, maxScore: previous.DiemToiDa })
        const [[report]] = await cx.execute('SELECT MaBaoCaoTKMon AS id FROM BAOCAOTKMON WHERE NguoiLap=? AND KhoaYeuCau=?', [actor, 'subject-check'])
        assert.equal((await reportRepository(cx).readSnapshot('subject', report.id)).header.DiemDatMon, '5.00')
        await policies.updatePolicy(previous.PhienBan + 1, { minAge: previous.TuoiToiThieu, maxAge: previous.TuoiToiDa,
          capacity: previous.SiSoToiDa, subjectPass: previous.DiemDatMon, semesterPass: previous.DiemDatHocKy, minScore: previous.DiemToiThieu, maxScore: previous.DiemToiDa })
      })
    })
    await t.test('student contact email is independent of the linked account email', async () => {
      const profile = await academicRepository(app).findStudent(studentId)
      const username = 'linked-student-' + year
      await db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,MaHocSinh) VALUES (?,?,'STUDENT',?)`,
        [username, profile.Email, studentId])
      const email = 'linked-' + year + '@example.test'
      await inTransaction(app, cx => academicRepository(cx).updateStudent({ id: studentId, name: profile.HoTen, gender: profile.GioiTinh,
        birth: profile.NgaySinh, address: profile.DiaChi, version: profile.PhienBan, email }))
      assert.equal((await academicRepository(app).findStudent(studentId)).Email, email)
      assert.equal((await administrationRepository(app).findAccount(username)).Email, profile.Email)
    })
  } finally {
    await Promise.all([app.end(), db.end()])
  }
})
