import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { createDatabasePool } from '../config/db.js'
import { localPool } from '../mysql/local.js'
import { credentialRepository } from '../repositories/credentials.js'
import { createAuthServices } from '../services/auth.js'
import { trustedActor } from '../services/foundation.js'
import { createBusinessServices } from '../services/index.js'
import { makeAcademicFixture } from './fixtures/academic.js'

test('quyền bổ sung cho giáo viên và cấp mật khẩu', { skip: !process.env.TS_MYSQL_TEST_PASSWORD || !process.env.TS_MYSQL_AUTH_PASSWORD }, async t => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  const authPool = createDatabasePool({ DB_PORT: process.env.TS_MYSQL_PORT ?? '33326', DB_USER: 'tssis_test_auth',
    DB_PASSWORD: process.env.TS_MYSQL_AUTH_PASSWORD, DB_NAME: 'tssis_test' })
  try {
    const f = await makeAcademicFixture(db)
    const clock = () => f.year + '-10-01'
    const bus = createBusinessServices(app, { clock })
    const actor = trustedActor({ accountId: f.actor, role: 'ADMIN' })
    async function linked(role, profileId) {
      const user = 'perm-' + role.toLowerCase() + '-' + profileId + '-' + f.year
      const [row] = await db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,${role === 'TEACHER' ? 'MaGiaoVien' : 'MaHocSinh'}) VALUES (?,?,?,?)`,
        [user, user + '@example.test', role, profileId])
      return trustedActor({ accountId: row.insertId, role, profileId })
    }
    const teacher = await linked('TEACHER', f.teacher)
    const student = f.students[0]
    await bus.students.enroll(actor, f.classId, f.termId, [student])
    const slot = { classId: f.classId, termId: f.termId, subjectId: f.subjectId }
    const grades = [{ studentId: student, scores: { '15PHUT': ['7'], '1TIET': ['8'] } }]
    const grant = (type, extra = {}) => bus.teacherPermissions.grant(actor, { teacherId: f.teacher, classId: f.classId, termId: f.termId, type,
      subjectIds: type === 'viewClass' ? undefined : [f.subjectId], ...extra })
    const mine = async () => (await bus.teacherPortal.workspace(teacher)).terms.find(row => row.id === f.termId)

    await t.test('chỉ Admin cấp được và dữ liệu cấp phải hợp lệ', async () => {
      await assert.rejects(bus.teacherPermissions.grant(teacher, { teacherId: f.teacher, ...slot, type: 'editGrades', subjectIds: [f.subjectId] }), { code: 'FORBIDDEN' })
      await assert.rejects(grant('owner'), { code: 'INVALID_INPUT' })
      await assert.rejects(grant('editGrades', { subjectIds: [] }), { code: 'INVALID_INPUT' })
      await assert.rejects(grant('viewClass', { subjectIds: [f.subjectId] }), { code: 'INVALID_INPUT' })
      await assert.rejects(grant('editGrades', { teacherId: 4294967295 }), { code: 'NOT_FOUND' })
      await assert.rejects(grant('editGrades', { subjectIds: [4294967295] }), { code: 'INVALID_CONTEXT' })
      await assert.rejects(bus.grades.gradebook(teacher, f.classId, f.termId, f.subjectId), { code: 'FORBIDDEN' })
      assert.deepEqual((await mine()).classes, [])
    })

    let permissionId
    await t.test('xem điểm chỉ đọc; nâng lên nhập điểm thì lưu được đúng lớp và học kỳ', async () => {
      await grant('viewGrades')
      assert.equal((await bus.grades.gradebook(teacher, f.classId, f.termId, f.subjectId)).version, 0)
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 0, grades }), { code: 'FORBIDDEN' })
      const [row] = await grant('editGrades')
      permissionId = row.id
      assert.deepEqual(row, { id: permissionId, teacherId: f.teacher, classId: f.classId, termId: f.termId, subjectId: f.subjectId, type: 'editGrades' })
      assert.equal((await bus.grades.save(teacher, { ...slot, version: 0, grades })).version, 1)
      await assert.rejects(bus.grades.save(teacher, { ...slot, classId: f.otherClass, version: 0, grades }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.grades.save(teacher, { ...slot, termId: f.term2, version: 0, grades }), { code: 'FORBIDDEN' })
      const view = await mine()
      assert.deepEqual(view.permissions, [{ id: permissionId, classId: f.classId, subjectId: f.subjectId, type: 'editGrades' }])
      assert.deepEqual(view.classes.map(item => item.id), [f.classId])
      assert.deepEqual(view.grades.map(item => item.scores['1TIET']), [['8.00']])
      assert.deepEqual((await bus.students.search(teacher, { termId: f.termId, classId: f.classId })).map(item => item.MaHocSinh), [student])
      await assert.rejects(bus.reports.preview(teacher, { type: 'semester', termId: f.termId, classId: f.classId }), { code: 'FORBIDDEN' })
      assert.deepEqual((await bus.directory.snapshot(actor)).permissions, [row])
    })

    await t.test('xem cả lớp đọc được kết quả học kỳ nhưng không nhập điểm', async () => {
      await grant('viewClass')
      await bus.teacherPermissions.revoke(actor, permissionId)
      assert.equal((await bus.reports.preview(teacher, { type: 'semester', termId: f.termId, classId: f.classId })).rows[0].size, 1)
      assert.equal((await bus.grades.studentResults(teacher, student, f.termId)).rows.length > 0, true)
      await assert.rejects(bus.grades.save(teacher, { ...slot, version: 1, grades }), { code: 'FORBIDDEN' })
    })

    await t.test('thu hồi thì mất quyền ngay và có nhật ký', async () => {
      for (const row of (await mine()).permissions) await bus.teacherPermissions.revoke(actor, row.id)
      await assert.rejects(bus.teacherPermissions.revoke(actor, permissionId), { code: 'NOT_FOUND' })
      await assert.rejects(bus.grades.gradebook(teacher, f.classId, f.termId, f.subjectId), { code: 'FORBIDDEN' })
      const [rows] = await db.execute("SELECT HanhDong FROM NHATKYNGHIEPVU WHERE LoaiTaiNguyen='permission' AND KhoaTaiNguyen=? ORDER BY MaSuKien",
        [[f.teacher, f.classId, f.termId, f.subjectId].join(':')])
      assert.deepEqual(rows.map(row => row.HanhDong), ['assign', 'update', 'unassign'])
    })

    await t.test('xóa lớp thì xóa luôn quyền đã cấp trên lớp đó', async () => {
      await grant('editGrades', { classId: f.otherClass })
      const { classes } = await bus.directory.snapshot(actor)
      await bus.directory.removeClass(actor, f.otherClass, classes.find(row => row.id === f.otherClass).version)
      assert.deepEqual((await bus.directory.snapshot(actor)).permissions, [])
    })

    await t.test('cấp mật khẩu dùng được ngay, đặt lại thì phiên cũ hết hiệu lực', async () => {
      const auth = createAuthServices({ credentials: credentialRepository(authPool), run: bus.run, secret: randomUUID() })
      const account = await bus.accounts.createLocked(actor, { username: 'perm-new-' + f.year, role: 'STUDENT', studentId: student })
      const accountId = account.MaTaiKhoan
      await assert.rejects(bus.accounts.issuePassword(teacher, accountId, { version: 1 }), { code: 'FORBIDDEN' })
      await assert.rejects(bus.accounts.issuePassword(actor, actor.accountId, { version: 1 }), { code: 'RULE_VIOLATION' })
      const kept = await bus.accounts.issuePassword(actor, accountId, { version: 1 })
      assert.equal(kept.locked, true)
      await assert.rejects(auth.login({ username: kept.username, password: kept.password }), { code: 'ACCOUNT_LOCKED' })
      await assert.rejects(bus.accounts.issuePassword(actor, accountId, { version: 1, unlock: true }), { code: 'CONFLICT' })
      const first = await bus.accounts.issuePassword(actor, accountId, { version: 2, unlock: true })
      const { token } = await auth.login({ username: first.username, password: first.password })
      assert.equal((await auth.verify(token)).actor.accountId, accountId)
      const second = await bus.accounts.issuePassword(actor, accountId, { version: 3 })
      assert.notEqual(second.password, first.password)
      await assert.rejects(auth.verify(token), { code: 'SESSION_EXPIRED' })
      await assert.rejects(auth.login({ username: first.username, password: first.password }), { code: 'INVALID_CREDENTIALS' })
      await assert.rejects(app.query('SELECT PasswordHash FROM TAIKHOAN'), { code: 'ER_COLUMNACCESS_DENIED_ERROR' })
    })
  } finally {
    await Promise.all([db.end(), app.end(), authPool.end()])
  }
})
