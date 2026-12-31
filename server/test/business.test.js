import assert from 'node:assert/strict'
import test from 'node:test'
import { localPool } from '../mysql/local.js'
import { academicRepository } from '../repositories/academic.js'
import { administrationRepository } from '../repositories/administration.js'
import { inTransaction } from '../repositories/transaction.js'
import { createBusinessServices } from '../services/index.js'
import { trustedActor } from '../services/foundation.js'
import { provisionalStatus, rounded, semesterAverage, subjectAverage } from '../services/results.js'
import { makeAcademicFixture } from './fixtures/academic.js'

test('result arithmetic preserves zero and incomplete sets; pass rule uses the two-decimal rounded average', () => {
  const type = (MaLoaiDiem, SoCot, HeSo) => ({ MaLoaiDiem, SoCot, HeSo })
  const two = [type('15PHUT', 1, '1.00'), type('1TIET', 1, '2.00'), type('CUOIKY', 0, '3.00')]
  const average = (short, period) => subjectAverage({ Diem: { '15PHUT': [short], '1TIET': [period] } }, two)
  const near = average('4.99', '5.00')
  const zero = average('0.00', '0.00')
  assert.deepEqual(near, { numerator: 1499, denominator: 300 })
  assert.deepEqual(zero, { numerator: 0, denominator: 300 })
  assert.equal(average('0.00', null), null)
  const three = [type('15PHUT', 1, '1.00'), type('1TIET', 1, '2.00'), type('CUOIKY', 1, '3.00')]
  assert.equal(subjectAverage({ Diem: { '15PHUT': ['10.00'], '1TIET': ['10.00'] } }, three), null)
  assert.equal(rounded(subjectAverage({ Diem: { '15PHUT': ['10.00'], '1TIET': ['10.00'], CUOIKY: ['0.00'] } }, three)), 5)
  // Nhiều cột và hệ số lẻ: (8 + 7 + 9 + 1,5 × 6 + 3 × 5) / (3 + 1,5 + 3) = 6,4
  const many = [type('15PHUT', 3, '1.00'), type('1TIET', 1, '1.50'), type('CUOIKY', 1, '3.00')]
  const full = { '15PHUT': ['8.00', '7.00', '9.00'], '1TIET': ['6.00'], CUOIKY: ['5.00'] }
  assert.equal(rounded(subjectAverage({ Diem: full }, many)), 6.4)
  assert.equal(subjectAverage({ Diem: { ...full, '15PHUT': ['8.00', null, '9.00'] } }, many), null)
  assert.equal(subjectAverage({ Diem: {} }, [type('15PHUT', 0, '1.00')]), null)
  assert.equal(semesterAverage([zero, null]), null)
  assert.deepEqual(semesterAverage([zero, near]), { numerator: 1499, denominator: 600 })
  // 4,9967 hiển thị 5 nên được tính đạt; 4,99 hiển thị 4,99 nên chưa đạt
  assert.equal(rounded(near), 5)
  assert.equal(provisionalStatus(near, { subjectPass: '5.00' }), 'passed')
  const below = average('4.99', '4.99')
  assert.equal(rounded(below), 4.99)
  assert.equal(provisionalStatus(below, { subjectPass: '5.00' }), 'failed')
  assert.equal(rounded({ numerator: 2003, denominator: 600 }), 3.34)
  assert.equal(rounded({ numerator: 999, denominator: 600 }), 1.67)
})

test('BUS last Admin race on dedicated empty account fixture', {
  skip: !process.env.TS_MYSQL_TEST_PASSWORD || process.env.TS_BUS_EMPTY_ACCOUNTS_TEST !== '1',
}, async () => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  try {
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM TAIKHOAN')
    assert.equal(total, 0, 'This acceptance test must run before any account fixtures')
    const accounts = createBusinessServices(app).accounts
    const actors = []
    for (const suffix of ['a', 'b']) {
      const [row] = await db.execute("INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,HoTenAdmin) VALUES (?,?,'ADMIN','Fixture')",
        ['bus-last-' + suffix, 'bus-last-' + suffix + '@example.test'])
      actors.push(trustedActor({ accountId: row.insertId, role: 'ADMIN' }))
    }
    const [first, second] = actors
    const outcomes = await Promise.allSettled([
      accounts.deactivate(first, second.accountId, 1), accounts.deactivate(second, first.accountId, 1),
    ])
    assert.equal(outcomes.filter(outcome => outcome.status === 'fulfilled').length, 1)
    assert.equal(outcomes.find(outcome => outcome.status === 'rejected').reason.code, 'FORBIDDEN')
    const [[survivor]] = await db.query("SELECT MaTaiKhoan FROM TAIKHOAN WHERE VaiTro='ADMIN' AND BiKhoa=0")
    const active = actors.find(actor => actor.accountId === survivor.MaTaiKhoan)
    await assert.rejects(accounts.deactivate(active, active.accountId, 1), { code: 'RULE_VIOLATION' })
    const [[{ count }]] = await db.query("SELECT COUNT(*) AS count FROM TAIKHOAN WHERE VaiTro='ADMIN' AND BiKhoa=0")
    assert.equal(count, 1)
  } finally {
    await Promise.all([app.end(), db.end()])
  }
})

test('BUS MySQL integration', { skip: !process.env.TS_MYSQL_TEST_PASSWORD }, async t => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  const bus = createBusinessServices(app, { clock: () => '2026-12-16', fixtureSnapshots: true })
  try {
    const f = await makeAcademicFixture(db)
    const actor = trustedActor({ accountId: f.actor, role: 'ADMIN', correlationId: 'bus-suite-' + f.year })
    async function linkedActor(role, profileId) {
      const user = role.toLowerCase() + '-' + profileId + '-' + f.year
      const column = role === 'TEACHER' ? 'MaGiaoVien' : 'MaHocSinh'
      const [row] = await db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,${column}) VALUES (?,?,?,?)`,
        [user, user + '@example.test', role, profileId])
      return trustedActor({ accountId: row.insertId, role, profileId })
    }
    const teacher = await linkedActor('TEACHER', f.teacher)
    const replacement = await linkedActor('TEACHER', f.replacement)
    const learner = await linkedActor('STUDENT', f.students[0])
    const profile = { name: 'Học sinh kiểm thử ' + f.year, birth: '2010-06-12', gender: 'Nữ',
      address: 'Fixture', email: 'bus-student-' + f.year + '@example.test' }
    let admitted
    let gradeVersion
    let reportId
    const slot = { classId: f.classId, termId: f.termId, subjectId: f.subjectId }

    await t.test('admission validates identity and age and blocks forged or wrong scope actors', async () => {
      await assert.rejects(bus.students.admit({ ...actor }, profile), { code: 'FORBIDDEN' })
      await assert.rejects(bus.students.admit(teacher, profile), { code: 'FORBIDDEN' })
      await assert.rejects(bus.students.admit(actor, null), { code: 'INVALID_INPUT' })
      await assert.rejects(bus.students.admit(actor, { ...profile, birth: '2020-01-01' }), { code: 'RULE_VIOLATION' })
      await assert.rejects(bus.students.admit(actor, { ...profile, birth: '2010-02-30' }), { code: 'INVALID_INPUT' })
      admitted = await bus.students.admit(actor, profile)
      assert.match(admitted.account.email, /@tssis\.edu\.vn$/u)
      assert.ok(admitted.account.temporaryPassword)
      await assert.rejects(bus.students.admit(actor, { ...profile, gender: 'Nam', name: '  hoc sinh kiem thu  ' + f.year }), { code: 'DUPLICATE' })
      const sameName = await bus.students.admit(actor, { ...profile, birth: '2010-06-13', email: '' })
      assert.notEqual(sameName.account.username, admitted.account.username)
      assert.equal(sameName.Email, '')
      const linked = await administrationRepository(db).findAccount(sameName.account.username)
      const change = { username: linked.TenDangNhap, version: linked.PhienBan, email: 'bus-doi-email-' + f.year + '@tssis.edu.vn' }
      await assert.rejects(bus.directory.updateAccount(learner, linked.MaTaiKhoan, change), { code: 'FORBIDDEN' })
      for (const fields of [{ role: 'ADMIN' }, { studentId: admitted.MaHocSinh }, { teacherId: f.teacher }]) {
        await assert.rejects(bus.directory.updateAccount(actor, linked.MaTaiKhoan, { ...change, ...fields }), { code: 'INVALID_INPUT' })
      }
      assert.equal((await bus.directory.updateAccount(actor, linked.MaTaiKhoan, change)).Email, change.email)
      const edited = await bus.students.update(actor, admitted.MaHocSinh, 1, { ...profile, address: 'Fixture cập nhật' })
      assert.equal(edited.PhienBan, 2)
      await assert.rejects(bus.students.profile(learner, admitted.MaHocSinh), { code: 'FORBIDDEN' })
      assert.equal((await bus.students.profile(learner, learner.profileId)).MaHocSinh, learner.profileId)
    })

    await t.test('roster transitions and final-seat race are atomic', async () => {
      await bus.students.enroll(actor, f.classId, f.termId, [admitted.MaHocSinh, learner.profileId])
      await assert.rejects(bus.students.enroll(actor, f.otherClass, f.termId, [learner.profileId]), { code: 'DUPLICATE' })
      const [one, two] = f.students.slice(2, 4)
      const settled = await Promise.allSettled([bus.students.enroll(actor, f.lastClass, f.termId, [one]),
        bus.students.enroll(actor, f.lastClass, f.termId, [two])])
      assert.equal(settled.filter(result => result.status === 'fulfilled').length, 1)
      assert.equal(settled.find(result => result.status === 'rejected').reason.code, 'RULE_VIOLATION')
      assert.equal((await bus.students.classView(actor, f.lastClass, f.termId)).students.length, 40)
      await bus.students.enroll(actor, f.otherClass, f.term2, [learner.profileId])
      assert.deepEqual((await bus.students.history(learner, learner.profileId)).map(row => row.MaLop), [f.otherClass, f.classId])
      const view = await bus.students.classView(learner, f.classId, f.termId)
      assert.equal(view.size, 2)
      assert.equal(Object.hasOwn(view, 'students'), false)
    })

    await t.test('assignment constraints, inactive subject and teaching/homeroom boundaries', async () => {
      await assert.rejects(bus.administration.assign(teacher, { ...slot, type: 'teaching', teacherId: f.teacher }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: 4294967295 }), { code: 'INVALID_CONTEXT' })
      await assert.rejects(bus.administration.assign(actor, { ...slot, classId: 4294967295, type: 'teaching', teacherId: f.teacher }), { code: 'INVALID_CONTEXT' })
      await assert.rejects(bus.administration.assign(actor, { ...slot, subjectId: 4294967295, type: 'teaching', teacherId: f.teacher }), { code: 'INVALID_CONTEXT' })
      const subject = await bus.administration.saveSubject(actor, { id: f.subjectId, version: 1, name: 'Fixture môn ' + f.year, active: false })
      await assert.rejects(bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: f.teacher }), { code: 'INVALID_CONTEXT' })
      await bus.administration.saveSubject(actor, { id: f.subjectId, version: subject.PhienBan, name: subject.TenMonHoc, active: true })
      await bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: f.teacher })
      await bus.administration.assign(actor, { ...slot, type: 'homeroom', teacherId: f.replacement })
      await assert.rejects(bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: f.teacher }), { code: 'DUPLICATE' })
      const replaced = await bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: f.replacement })
      assert.equal(replaced.teacherId, f.replacement)
      await bus.administration.assign(actor, { ...slot, type: 'teaching', teacherId: f.teacher })
      assert.equal((await bus.administration.assignments(teacher, f.termId)).slots[0].MaMonHoc, f.subjectId)
      assert.equal((await bus.students.profile(teacher, learner.profileId, f.termId)).MaLop, f.classId)
      assert.deepEqual((await bus.students.search(teacher, { ...slot, studentId: admitted.MaHocSinh, prefix: 'Học sinh' }))
        .map(row => row.MaHocSinh), [admitted.MaHocSinh])
      assert.deepEqual((await bus.students.search(actor, { ...slot, studentId: admitted.MaHocSinh }))
        .map(row => row.MaHocSinh), [admitted.MaHocSinh])
      await assert.rejects(bus.students.search(teacher, { termId: f.termId, classId: f.otherClass }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.students.classView(teacher, f.otherClass, f.termId), { code: 'FORBIDDEN' })
      const [[{ count }]] = await db.execute("SELECT COUNT(*) AS count FROM NHATKYNGHIEPVU WHERE LoaiTaiNguyen='teaching' AND KhoaTaiNguyen=?",
        [f.classId + ':' + f.termId + ':' + f.subjectId])
      // Phân công ban đầu, thay giáo viên rồi đổi lại: ba dòng nhật ký.
      assert.equal(count, 3)
    })

    await t.test('grade batches validate roster, preserve NULL/zero and reject lost updates', async () => {
      const grades = [{ studentId: learner.profileId, scores: { '15PHUT': ['0'], '1TIET': ['9.00'] } },
        { studentId: admitted.MaHocSinh, scores: { '15PHUT': ['4.99'], '1TIET': [null] } }]
      await assert.rejects(bus.grades.save(replacement, { ...slot, version: 0, grades }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.grades.save(learner, { ...slot, version: 0, grades }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 0, grades: [null] }), { code: 'INVALID_INPUT' })
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 0, grades: [{ ...grades[0], scores: { '15PHUT': ['10.01'] } }] }), { code: 'INVALID_INPUT' })
      await assert.rejects(bus.grades.save(teacher, { ...slot, termId: f.term2, version: 0, grades }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 0,
        grades: [...grades, { studentId: f.students[1], scores: { '15PHUT': ['8'], '1TIET': ['8'] } }] }), { code: 'INVALID_CONTEXT' })
      assert.equal((await bus.grades.gradebook(teacher, f.classId, f.termId, f.subjectId)).version, 0)
      const result = await bus.grades.save(teacher, { ...slot, version: 0, grades })
      gradeVersion = result.version
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 0, grades }), { code: 'CONFLICT' })
      const personal = await bus.grades.studentResults(learner, learner.profileId, f.termId)
      assert.equal(personal.rows[0].Diem['15PHUT'][0], '0.00')
      assert.deepEqual(personal.semester, { numerator: 1800, denominator: 300 })
      const partial = await bus.grades.studentResults(actor, admitted.MaHocSinh, f.termId)
      assert.equal(partial.rows[0].Diem['1TIET'], undefined)
      assert.equal(partial.semester, null)
    })

    await t.test('teacher workspace chỉ trả lớp, học sinh, môn và điểm trong phạm vi phân công', async () => {
      const portal = createBusinessServices(app, { clock: () => f.year + '-10-01' }).teacherPortal
      const mine = await portal.workspace(teacher)
      const term = mine.terms.find(row => row.id === f.termId)
      assert.equal(mine.teacher.id, f.teacher)
      assert.equal(mine.currentTermId, f.termId)
      assert.deepEqual(term.classes.map(row => row.id), [f.classId])
      assert.deepEqual(term.students.map(row => row.id).sort(), [learner.profileId, admitted.MaHocSinh].sort())
      assert.deepEqual(term.gradebooks, [{ classId: f.classId, subjectId: f.subjectId, version: gradeVersion }])
      assert.deepEqual(term.grades.find(row => row.studentId === learner.profileId),
        { classId: f.classId, subjectId: f.subjectId, studentId: learner.profileId, scores: { '15PHUT': ['0.00'], '1TIET': ['9.00'] } })
      assert.equal(term.grades.find(row => row.studentId === admitted.MaHocSinh).scores['1TIET'], undefined)
      // replacement là chủ nhiệm: xem được điểm nhưng không có phân công giảng dạy
      const homeroom = (await portal.workspace(replacement)).terms.find(row => row.id === f.termId)
      assert.deepEqual(homeroom.classes.map(row => row.homeroomTeacherId), [f.replacement])
      assert.equal(homeroom.grades.length, 2)
      assert.ok(homeroom.teaching.every(row => row.teacherId !== f.replacement))
      assert.equal((await portal.workspace(teacher)).terms.find(row => row.id === f.term2).classes.length, 0)
      const text = JSON.stringify(mine)
      for (const field of ['address', 'birth', 'NgaySinh', 'DiaChi']) assert.equal(text.includes(field), false)
      await assert.rejects(portal.workspace(learner), { code: 'FORBIDDEN' })
      await assert.rejects(portal.workspace(actor), { code: 'FORBIDDEN' })
    })

    await t.test('provisional reports and isolated snapshots preserve prior results and scope', async () => {
      const selection = { type: 'subject', termId: f.termId, subjectId: f.subjectId, classId: f.classId }
      const preview = await bus.reports.preview(teacher, selection)
      assert.equal(preview.classification, 'PENDING_APPROVAL')
      assert.deepEqual(preview.rows.map(({ size, passed, missing, passRate }) => ({ size, passed, missing, passRate })),
        [{ size: 2, passed: 1, missing: 1, passRate: '50.00' }])
      const empty = await bus.reports.preview(actor, { ...selection, classId: f.otherClass })
      assert.equal(empty.rows[0].passRate, null)
      await assert.rejects(bus.reports.preview(teacher, { ...selection, type: 'semester', subjectId: undefined }), { code: 'FORBIDDEN' })
      const saved = await bus.reports.createSnapshot(actor, { ...selection, key: 'bus-subject' })
      reportId = saved.id
      await bus.reports.createSnapshot(actor, { type: 'semester', termId: f.termId, classId: f.classId, key: 'bus-semester' })
      assert.equal((await bus.reports.readSnapshot(teacher, 'subject', reportId)).rows[0].SoLuongDat, 1)
      assert.equal((await bus.reports.listSnapshots(teacher, selection))[0].id, reportId)
      const classSelection = { type: 'subject', classId: selection.classId, termId: selection.termId }
      assert.ok((await bus.reports.listSnapshots(actor, classSelection)).some(row => row.id === reportId))
      await assert.rejects(bus.reports.readSnapshot(learner, 'subject', reportId), { code: 'FORBIDDEN' })
      const oldPolicy = await bus.administration.regulations(actor)
      await assert.rejects(bus.administration.updateRegulations(actor, { ...oldPolicy, minAge: oldPolicy.maxAge + 1 }), { code: 'RULE_VIOLATION' })
      const updated = await bus.administration.updateRegulations(actor, { ...oldPolicy, subjectPass: '10.00' })
      try {
        assert.equal((await bus.reports.preview(actor, selection)).rows[0].passed, 0)
        assert.equal((await bus.reports.readSnapshot(actor, 'subject', reportId)).header.DiemDatMon, oldPolicy.subjectPass)
        assert.deepEqual(await bus.reports.createSnapshot(actor, { ...selection, key: 'bus-subject' }),
          { id: reportId, created: false })
        await assert.rejects(bus.reports.createSnapshot(actor, { ...selection, classId: f.otherClass, key: 'bus-subject' }), { code: 'CONFLICT' })
        const [[{ count }]] = await db.execute("SELECT COUNT(*) AS count FROM NHATKYNGHIEPVU WHERE LoaiTaiNguyen='policy' AND TuongQuan=?", [actor.correlationId])
        assert.ok(count >= 1)
      } finally {
        await bus.administration.updateRegulations(actor, { ...oldPolicy, version: updated.version })
      }
    })

    await t.test('grade writer rechecks assignment after a concurrent change', async () => {
      let markReady
      let release
      const changed = new Promise(resolve => { markReady = resolve })
      const hold = new Promise(resolve => { release = resolve })
      const changing = inTransaction(app, async cx => {
        await academicRepository(cx).lockClassTerm(f.classId, f.termId)
        await administrationRepository(cx).replaceTeaching({ ...slot, teacherId: f.replacement, version: 3, actorId: actor.accountId })
        markReady()
        await hold
      })
      try {
        await Promise.race([changed, changing])
        const saving = bus.grades.save(teacher, { ...slot, version: gradeVersion,
          grades: [{ studentId: learner.profileId, scores: { '15PHUT': ['10'], '1TIET': ['10'] } }] })
        const forbidden = assert.rejects(saving, { code: 'FORBIDDEN' })
        release()
        await forbidden
      } finally {
        release()
        await changing
      }
      const saved = await bus.grades.save(replacement, { ...slot, version: gradeVersion,
        grades: [{ studentId: learner.profileId, scores: { '15PHUT': ['1'], '1TIET': ['1'] } }] })
      assert.equal(saved.version, gradeVersion + 1)
      assert.equal((await bus.reports.readSnapshot(actor, 'subject', reportId)).rows[0].SoLuongDat, 1)
    })

    await t.test('accounts are provisioned locked, preserve metadata and reject duplicate and mismatched links', async () => {
      const input = { username: 'bus-locked-' + f.year, role: 'STUDENT', studentId: f.students[1] }
      const account = await bus.accounts.createLocked(actor, input)
      assert.equal(Boolean(account.BiKhoa), true)
      assert.equal(Object.hasOwn(account, 'PasswordHash'), false)
      await assert.rejects(bus.accounts.createLocked(actor, input), { code: 'DUPLICATE' })
      await assert.rejects(bus.accounts.createLocked(actor, { ...input, teacherId: f.teacher }), { code: 'RULE_VIOLATION' })
      await assert.rejects(bus.accounts.createLocked(actor, { ...input, password: 'fixture-should-not-be-accepted' }), { code: 'INVALID_INPUT' })
      assert.equal(Boolean((await bus.accounts.deactivate(actor, learner.accountId, 1)).BiKhoa), true)
      await assert.rejects(bus.students.profile(learner, learner.profileId), { code: 'FORBIDDEN' })
    })
  } finally {
    await Promise.all([app.end(), db.end()])
  }
})
