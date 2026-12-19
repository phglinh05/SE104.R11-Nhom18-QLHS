import { adminOnly, email, fail, id, object, required, text } from './foundation.js'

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
        if (/\s/u.test(username) || !['ADMIN', 'TEACHER', 'STUDENT'].includes(role) ||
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
          email: email(linked ? linked.Email : input.email) })
        await audit({ resource: 'account', resourceId: accountId, action: 'create', after: { locked: true } })
        return admin.findAccountById(accountId)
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
