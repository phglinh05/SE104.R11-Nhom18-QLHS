import assert from 'node:assert/strict'
import test from 'node:test'
import { localPool } from '../mysql/local.js'
import { trustedActor } from '../services/foundation.js'
import { createBusinessServices } from '../services/index.js'
import { outcomeOf } from '../services/schoolYear.js'
import { makeAcademicFixture } from './fixtures/academic.js'

test('quy tắc xét lên lớp', () => {
  assert.equal(outcomeOf(['passed', 'passed'], true, false), 'promoted')
  assert.equal(outcomeOf(['passed', 'passed'], true, true), 'completed')
  assert.equal(outcomeOf(['failed', 'passed'], true, false), 'retained')
  assert.equal(outcomeOf(['failed', 'missing'], true, false), 'pending')
  assert.equal(outcomeOf(['passed'], false, false), 'pending')
  assert.equal(outcomeOf(['passed'], true, false), 'promoted')
})

test('Admin: lớp, môn, chuyển lớp và năm học mới trên MySQL', { skip: !process.env.TS_MYSQL_TEST_PASSWORD }, async t => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  try {
    const f = await makeAcademicFixture(db)
    const actor = trustedActor({ accountId: f.actor, role: 'ADMIN' })
    const bus = createBusinessServices(app, { clock: () => f.year + '-10-01' })
    const [good, weak, unfinished] = f.students
    const levels = Object.fromEntries((await db.query('SELECT MaKhoi,TenKhoi FROM KHOI'))[0].map(row => [row.TenKhoi, row.MaKhoi]))
    const versionOf = async (classId, termId) => (await bus.grades.gradebook(actor, classId, termId, f.subjectId)).version
    const grade = async (classId, termId, studentId, shortScore, periodScore) => bus.grades.save(actor, { classId, termId,
      subjectId: f.subjectId, version: await versionOf(classId, termId), grades: [{ studentId, shortScore, periodScore }] })
    const offered = async (termId, subjectId) => (await db.execute(
      'SELECT TinhVaoTongKet FROM MONHOCKY WHERE MaHocKy=? AND MaMonHoc=?', [termId, subjectId]))[0][0]?.TinhVaoTongKet
    const rule = { code: 'RULE_VIOLATION' }

    await t.test('tên lớp phải đúng khối; chỉ xóa được lớp trống', async () => {
      const make = (name, level) => bus.directory.saveClass(actor, { name, levelId: levels[level], yearId: f.yearId })
      await assert.rejects(make('11A5', '10'), rule)
      await assert.rejects(make('100', '10'), rule)
      const group = await make('10A5', '10')
      await bus.administration.assign(actor, { type: 'homeroom', classId: group.MaLop, termId: f.termId, teacherId: f.teacher })
      await assert.rejects(bus.directory.removeClass(actor, group.MaLop, 9), { code: 'CONFLICT' })
      await bus.directory.removeClass(actor, group.MaLop, 1)
      assert.equal((await db.execute('SELECT 1 FROM LOP WHERE MaLop=?', [group.MaLop]))[0].length, 0)
      await assert.rejects(bus.directory.removeClass(actor, f.lastClass, 1), rule)
      await assert.rejects(bus.directory.saveClass(actor, { id: f.lastClass, version: 1, name: '11A3', levelId: levels['11'] }), rule)
    })

    await t.test('môn mới vào các kỳ chưa kết thúc; ngừng môn không đổi kỳ đã qua; xóa môn chưa dùng', async () => {
      const later = createBusinessServices(app, { clock: () => (f.year + 1) + '-02-01' })
      const subject = await later.administration.saveSubject(actor, { name: 'Môn thử ' + f.year })
      assert.equal(await offered(f.termId, subject.MaMonHoc), undefined)
      assert.equal(await offered(f.term2, subject.MaMonHoc), 1)
      const stopped = await later.administration.saveSubject(actor, { id: f.subjectId, version: 1, name: 'Fixture môn ' + f.year, active: false })
      assert.equal(await offered(f.termId, f.subjectId), 1)
      assert.equal(await offered(f.term2, f.subjectId), 0)
      await later.administration.saveSubject(actor, { id: f.subjectId, version: stopped.PhienBan, name: stopped.TenMonHoc, active: true })
      assert.equal(await offered(f.term2, f.subjectId), 1)
      await bus.administration.removeSubject(actor, subject.MaMonHoc, 1)
      assert.equal(await offered(f.term2, subject.MaMonHoc), undefined)
    })

    await t.test('không giảm sĩ số tối đa xuống dưới sĩ số lớp hiện có', async () => {
      const policy = await bus.administration.regulations(actor)
      await assert.rejects(bus.administration.updateRegulations(actor, { ...policy, capacity: 38 }), rule)
    })

    await t.test('chuyển lớp: điểm đi theo học sinh, lớp đầy thì bị chặn', async () => {
      await bus.directory.enrollYear(actor, f.classId, [good, weak, unfinished])
      await grade(f.classId, f.termId, good, '8', '9')
      await grade(f.classId, f.termId, weak, '0', '3')
      await assert.rejects(bus.administration.removeSubject(actor, f.subjectId, 3), rule)
      const moved = await bus.schoolYear.transfer(actor, good, f.otherClass)
      assert.deepEqual(moved.termIds, [f.termId, f.term2])
      const target = await bus.grades.gradebook(actor, f.otherClass, f.termId, f.subjectId)
      assert.deepEqual(target.rows.map(row => [row.MaHocSinh, row.Diem15Phut, row.Diem1Tiet]), [[good, '8.00', '9.00']])
      assert.deepEqual((await bus.grades.gradebook(actor, f.classId, f.termId, f.subjectId)).rows.map(row => row.MaHocSinh), [weak, unfinished])
      const filler = f.students[3]
      await bus.directory.enrollYear(actor, f.otherClass, [filler])
      const tiny = await bus.administration.regulations(actor)
      const [[{ SiSo }]] = await db.execute('SELECT COUNT(*) AS SiSo FROM XEPLOP WHERE MaLop=? AND MaHocKy=?', [f.lastClass, f.termId])
      assert.equal(SiSo, tiny.capacity - 1)
      await bus.schoolYear.transfer(actor, filler, f.lastClass)
      await assert.rejects(bus.schoolYear.transfer(actor, good, f.lastClass), rule)
      // Hết học kỳ I thì chỉ học kỳ II đổi lớp
      const later = createBusinessServices(app, { clock: () => (f.year + 1) + '-02-01' })
      assert.deepEqual((await later.schoolYear.transfer(actor, good, f.classId)).termIds, [f.term2])
      assert.equal((await db.execute('SELECT MaLop FROM XEPLOP WHERE MaHocSinh=? AND MaHocKy=?', [good, f.termId]))[0][0].MaLop, f.otherClass)
      await later.schoolYear.transfer(actor, good, f.otherClass)
    })

    await t.test('nghỉ học: giữ kỳ đã xong, bỏ kỳ đang học, khóa tài khoản; ghi nhầm thì đi học lại', async () => {
      const student = f.students[4] // đang ở lastClass, chỉ xếp học kỳ I
      const count = async termId => (await bus.students.classView(actor, f.lastClass, termId)).students.length
      const before = await count(f.termId)
      const [account] = await db.execute("INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,MaHocSinh) VALUES (?,?,'STUDENT',?)",
        ['nghi-' + f.year, 'nghi-' + f.year + '@example.test', student])
      const leave = { date: f.year + '-09-20', reason: 'Nghỉ học' }
      await assert.rejects(bus.schoolYear.setLeave(actor, student, 1, { ...leave, date: f.year + '-11-01' }), rule)
      await assert.rejects(bus.schoolYear.setLeave(actor, student, 1, { ...leave, reason: 'Khác' }), { code: 'INVALID_INPUT' })
      await bus.schoolYear.setLeave(actor, student, 1, leave)
      assert.equal(await count(f.termId), before - 1)
      const report = await bus.reports.preview(actor, { type: 'subject', termId: f.termId, subjectId: f.subjectId, classId: f.lastClass })
      assert.equal(report.rows[0].size, before - 1)
      const [[locked]] = await db.execute('SELECT BiKhoa,PhienBan FROM TAIKHOAN WHERE MaTaiKhoan=?', [account.insertId])
      assert.equal(locked.BiKhoa, 1)
      await assert.rejects(bus.directory.activateAccount(actor, account.insertId, locked.PhienBan), rule)
      await assert.rejects(bus.schoolYear.transfer(actor, student, f.classId), rule)
      const seen = (await bus.directory.snapshot(actor, { yearId: f.yearId })).students.find(row => row.id === student)
      assert.deepEqual([seen.left, seen.enrollments], [{ ...leave, classId: f.lastClass }, {}])
      // Có người khác vào chỗ trống thì không trở lại được; còn chỗ thì về lớp cũ
      await bus.schoolYear.transfer(actor, good, f.lastClass)
      await assert.rejects(bus.schoolYear.setLeave(actor, student, 2, null), rule)
      await bus.schoolYear.transfer(actor, good, f.otherClass)
      await bus.schoolYear.setLeave(actor, student, 2, null)
      assert.equal(await count(f.termId), before)
      // Nghỉ trong học kỳ II thì học kỳ I vẫn tính
      const later = createBusinessServices(app, { clock: () => (f.year + 1) + '-02-01' })
      await later.schoolYear.setLeave(actor, student, 3, { date: (f.year + 1) + '-01-20', reason: 'Chuyển trường' })
      assert.equal(await count(f.termId), before)
      await later.schoolYear.setLeave(actor, student, 4, null)
    })

    await t.test('báo cáo theo khối chỉ lưu các lớp của khối', async () => {
      const other = await bus.directory.saveClass(actor, { name: '11A1', levelId: levels['11'], yearId: f.yearId })
      const base = { type: 'subject', termId: f.termId, subjectId: f.subjectId }
      const { id } = await bus.reports.createSnapshot(actor, { ...base, level: '11', key: 'khoi-11' })
      const saved = await bus.reports.readSnapshot(actor, 'subject', id)
      assert.equal(saved.header.NhanKhoiLoc, '11')
      assert.deepEqual(saved.rows.map(row => row.MaLop), [other.MaLop])
      await assert.rejects(bus.directory.removeClass(actor, other.MaLop, 1), rule)
      await assert.rejects(bus.reports.preview(actor, { ...base, level: '12' }), { code: 'INVALID_CONTEXT' })
    })

    await t.test('tạo năm học mới, xét lên lớp và phân lớp', async () => {
      const dates = { start: (f.year + 1) + '-09-05', firstEnd: (f.year + 2) + '-01-15', secondStart: (f.year + 2) + '-01-16',
        end: (f.year + 2) + '-05-31', copyClasses: true }
      await assert.rejects(bus.schoolYear.createYear(actor, { ...dates, secondStart: dates.start }), rule)
      await assert.rejects(bus.schoolYear.createYear(actor, { ...dates, start: (f.year + 3) + '-09-05' }), rule)
      const next = await bus.schoolYear.createYear(actor, dates)
      await grade(f.otherClass, f.term2, good, '5', '5')
      await grade(f.classId, f.term2, weak, '9', '9')
      const view = await bus.schoolYear.promotion(actor, f.yearId)
      const row = studentId => view.students.find(item => item.id === studentId)
      assert.deepEqual([row(good).outcome, row(good).nextLevel], ['promoted', '11'])
      assert.deepEqual([row(weak).outcome, row(weak).nextLevel], ['retained', '10'])
      assert.deepEqual([row(unfinished).outcome, row(unfinished).nextLevel], ['pending', null])
      const classOf = name => view.classes.find(item => item.name === name).id
      await assert.rejects(bus.schoolYear.placeAll(actor, [{ studentId: good, classId: classOf('10A1') }]), rule)
      await assert.rejects(bus.schoolYear.placeAll(actor, [{ studentId: unfinished, classId: classOf('11A1') }]), rule)
      // Một học sinh sai khối thì không lưu ai
      await assert.rejects(bus.schoolYear.placeAll(actor, [
        { studentId: weak, classId: classOf('10A1') }, { studentId: unfinished, classId: classOf('11A1') }]), rule)
      assert.equal((await bus.schoolYear.promotion(actor, f.yearId)).students.filter(item => item.nextClassId).length, 0)
      await bus.schoolYear.placeAll(actor, [{ studentId: good, classId: classOf('11A1') }, { studentId: weak, classId: classOf('10A1') }])
      const after = await bus.schoolYear.promotion(actor, f.yearId)
      assert.equal(after.students.find(item => item.id === good).nextClassId, classOf('11A1'))
      assert.equal(after.classes.find(item => item.name === '11A1').size, 1)
      const snapshot = await bus.directory.snapshot(actor, { yearId: next.id })
      assert.deepEqual(snapshot.students.find(item => item.id === good).previous, { className: '10A2', outcome: 'promoted', nextLevel: '11' })
      assert.equal(Object.keys(snapshot.students.find(item => item.id === good).enrollments).length, 2)
    })

    await t.test('học sinh đã xếp lớp trước cho năm sau vẫn thấy năm đang học', async () => {
      const [account] = await db.execute("INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,MaHocSinh) VALUES (?,?,'STUDENT',?)",
        ['len-lop-' + f.year, 'len-lop-' + f.year + '@example.test', good])
      const learner = trustedActor({ accountId: account.insertId, role: 'STUDENT', profileId: good })
      const now = await bus.studentPortal.dashboard(learner)
      assert.equal(now.termId, f.termId)
      const nextYear = createBusinessServices(app, { clock: () => (f.year + 1) + '-10-01' })
      const after = await nextYear.studentPortal.dashboard(learner)
      assert.equal(after.class.name, '11A1')
      assert.equal(after.yearResult.outcome, 'pending')
      // Xem lại năm cũ: điểm, lớp và kết quả của năm đó; lớp hiện tại vẫn là lớp của năm nay
      const old = await nextYear.studentPortal.dashboard(learner, f.termId)
      assert.deepEqual([old.class.name, old.currentClass.name], ['10A2', '11A1'])
      assert.notEqual(old.results.subjects[0].average, null)
      assert.deepEqual(old.yearResult, { outcome: 'promoted', nextLevel: '11' })
      await assert.rejects(bus.schoolYear.promotion(learner, f.yearId), { code: 'FORBIDDEN' })
    })
  } finally {
    await Promise.all([app.end(), db.end()])
  }
})
