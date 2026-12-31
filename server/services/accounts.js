import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { adminOnly, fail, id, object, required, text } from './foundation.js'

export function accountServices(run) {
  return {
    find(actor, username) {
      return run(actor, adminOnly, async ({ admin }) => required(await admin.findAccount(text(username, 64, 'username')), 'Account not found'))
    },
    createLocked(actor, input) {
      return run(actor, adminOnly, async ({ academic, admin, audit }) => {
        object(input)
        const username = text(input.username, 64, 'username')
        const role = input.role
        if (!/^[a-z0-9][a-z0-9._-]*$/iu.test(username) || !['ADMIN', 'TEACHER', 'STUDENT'].includes(role) ||
            Object.keys(input).some(key => !['username', 'role', 'studentId', 'teacherId', 'name', 'email'].includes(key))) {
          fail('INVALID_INPUT', 'Invalid account fields')
        }
        const studentId = input.studentId ?? null
        const teacherId = input.teacherId ?? null
        if ((role === 'ADMIN' && (studentId !== null || teacherId !== null)) ||
            (role === 'TEACHER' && (teacherId === null || studentId !== null)) ||
            (role === 'STUDENT' && (studentId === null || teacherId !== null))) fail('RULE_VIOLATION', 'Role and profile do not match')
        const linked = role === 'TEACHER' ? required(await admin.findTeacher(id(teacherId), true), 'Teacher not found') :
          role === 'STUDENT' ? required(await academic.findStudent(id(studentId)), 'Student not found') : null
        if (role === 'TEACHER' && !linked.HoatDong) fail('RULE_VIOLATION', 'Teacher is inactive')
        const accountId = await admin.insertLockedAccount({ username, role, studentId, teacherId,
          adminName: role === 'ADMIN' ? text(input.name, 100, 'admin name') : null,
          email: username.toLowerCase() + '@tssis.edu.vn' })
        await audit({ resource: 'account', resourceId: accountId, action: 'create', after: { locked: true } })
        return admin.findAccountById(accountId)
      }, { write: true, exclusive: true })
    },
    // Cấp hoặc đặt lại mật khẩu: máy chủ tự sinh, chỉ trả về một lần. Phiên đăng nhập cũ của tài khoản hết hiệu lực.
    async issuePassword(actor, accountId, { version, unlock = false } = {}) {
      return run(actor, adminOnly, async ({ academic, admin, audit }) => {
        if (typeof unlock !== 'boolean') fail('INVALID_INPUT', 'Invalid unlock')
        if (id(accountId) === actor.accountId) fail('RULE_VIOLATION', 'Cannot reset own password')
        const target = required(await admin.findAccountById(accountId), 'Account not found')
        const locked = Boolean(target.BiKhoa) && !unlock
        if (!locked && target.MaHocSinh && (await academic.findStudent(target.MaHocSinh)).NgayNghi) fail('RULE_VIOLATION', 'Student has left the school')
        const password = randomBytes(9).toString('base64url')
        await admin.setPassword(accountId, id(version, 'version'), await bcrypt.hash(password, 10), locked)
        await audit({ resource: 'account', resourceId: accountId, action: 'update',
          before: { locked: Boolean(target.BiKhoa) }, after: { locked } })
        return { password, username: target.TenDangNhap, locked }
      }, { write: true, exclusive: true })
    },
    deactivate(actor, accountId, version) {
      return run(actor, adminOnly, async ({ admin, audit }) => {
        id(accountId)
        id(version, 'version')
        const activeAdmins = await admin.lockAdminInvariant()
        const target = required(await admin.findAccountById(accountId, true), 'Account not found')
        if (target.PhienBan !== version) fail('CONFLICT', 'Account version changed')
        if (target.BiKhoa) return target
        if (target.VaiTro === 'ADMIN' && activeAdmins.length <= 1) fail('RULE_VIOLATION', 'Cannot disable last active administrator')
        await admin.setAccountLocked(accountId, version, true)
        await audit({ resource: 'account', resourceId: accountId, action: 'lock', before: { locked: false }, after: { locked: true } })
        return admin.findAccountById(accountId)
      }, { write: true, exclusive: true })
    },
  }
}
