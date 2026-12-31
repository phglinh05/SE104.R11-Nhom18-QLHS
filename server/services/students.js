import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { adminOnly, allRoles, canReadClass, classTerm, date, email, fail, id, normalizeName, object, pagination, required, teacherScope, text } from './foundation.js'

const referenceDay = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(new Date())

function profile(input) {
  object(input)
  const gender = text(input.gender, 5, 'gender')
  if (!['Nam', 'Nữ'].includes(gender)) fail('INVALID_INPUT', 'Invalid gender')
  return { name: text(input.name, 100, 'name'), birth: date(input.birth, 'birth'), gender,
    address: text(input.address, 150, 'address'), email: input.email === '' || input.email == null ? '' : email(input.email) }
}

async function validateProfile(academic, values, policy, today, previous) {
  const age = Number(today.slice(0, 4)) - Number(values.birth.slice(0, 4))
  if (values.birth > today || (previous?.NgaySinh !== values.birth && (age < policy.TuoiToiThieu || age > policy.TuoiToiDa))) {
    fail('RULE_VIOLATION', 'Admission age is outside current regulations')
  }
  const sameIdentity = (await academic.identityCandidates(values.birth)).some(row =>
    row.MaHocSinh !== previous?.MaHocSinh &&
    normalizeName(row.HoTen) === normalizeName(values.name))
  if (sameIdentity) fail('DUPLICATE', 'Student identity already exists')
}

export function studentServices(run, clock = referenceDay) {
  return {
    admit(actor, input) {
      return run(actor, adminOnly, async ({ academic, admin, policy, audit }) => {
        object(input)
        const today = date(clock(), 'admission date')
        const admissionYear = input.admissionYear ?? Number(today.slice(0, 4))
        if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > Number(today.slice(0, 4)) + 1) {
          fail('INVALID_INPUT', 'Invalid admission year')
        }
        const stem = normalizeName(text(input.name, 100, 'name')).replace(/[^a-z0-9]/g, '').slice(0, 48) || 'hocsinh'
        const yearSuffix = String(admissionYear).slice(-2)
        let username = stem + yearSuffix
        for (let index = 2; await admin.accountAddressTaken(username, username + '@tssis.edu.vn'); index++) {
          username = stem + index + yearSuffix
        }
        const accountEmail = username + '@tssis.edu.vn'
        const values = profile(input)
        await validateProfile(academic, values, policy, today)
        const temporaryPassword = randomBytes(12).toString('base64url')
        const studentId = await academic.insertStudent(values)
        const accountId = await admin.insertLockedAccount({ username, email: accountEmail, role: 'STUDENT',
          studentId, teacherId: null, adminName: null })
        await admin.setPassword(accountId, 1, await bcrypt.hash(temporaryPassword, 10), false)
        await audit({ resource: 'studentProfile', resourceId: studentId, action: 'create', after: { version: 1 } })
        await audit({ resource: 'account', resourceId: accountId, action: 'create', after: { locked: false } })
        return { ...await academic.findStudent(studentId), account: { username, email: accountEmail, temporaryPassword } }
      }, { write: true, exclusive: true })
    },
    update(actor, studentId, version, input) {
      return run(actor, adminOnly, async ({ academic, policy, audit }) => {
        const previous = required(await academic.findStudent(id(studentId)), 'Student not found')
        const values = profile(input)
        id(version, 'version')
        await validateProfile(academic, values, policy, date(clock(), 'admission date'), previous)
        await academic.updateStudent({ id: studentId, version, ...values })
        await audit({ resource: 'studentProfile', resourceId: studentId, action: 'update',
          before: { version }, after: { version: version + 1 } })
        return academic.findStudent(studentId)
      }, { write: true, exclusive: true })
    },
    search(actor, filters = {}) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        object(filters)
        const termId = filters.termId == null ? null : id(filters.termId, 'term')
        const classId = filters.classId == null ? null : id(filters.classId, 'class')
        const studentId = filters.studentId == null ? null : id(filters.studentId, 'student')
        const query = { prefix: text(filters.prefix ?? '', 100, 'search prefix', true), classId, studentId, ...pagination(filters) }
        if (classId !== null) await classTerm(context.academic, classId, termId)
        if (actor.role === 'ADMIN') return context.academic.searchStudents({ ...query, termId })
        const scope = await teacherScope(context, termId)
        if (classId !== null && !canReadClass(scope, classId)) fail('FORBIDDEN', 'Class outside assignment')
        return context.academic.assignedStudents(actor.profileId, termId, query)
      })
    },
    profile(actor, studentId, termId) {
      return run(actor, allRoles, async context => {
        id(studentId, 'student')
        if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
        if (actor.role === 'TEACHER') {
          const scope = await teacherScope(context, termId)
          const membership = await context.academic.findEnrollment(studentId, termId)
          if (!membership || !canReadClass(scope, membership.MaLop)) fail('FORBIDDEN', 'Student outside assignment')
          const row = required(await context.academic.findStudent(studentId), 'Student not found')
          return { MaHocSinh: row.MaHocSinh, HoTen: row.HoTen, MaLop: membership.MaLop }
        }
        return required(await context.academic.findStudent(studentId), 'Student not found')
      })
    },
    history(actor, studentId) {
      return run(actor, ['ADMIN', 'STUDENT'], async ({ academic }) => {
        id(studentId, 'student')
        if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
        required(await academic.findStudent(studentId), 'Student not found')
        return academic.enrollmentHistory(studentId)
      })
    },
    classView(actor, classId, termId) {
      return run(actor, allRoles, async context => {
        const { academic, admin } = context
        const group = await classTerm(academic, classId, termId)
        if (actor.role === 'STUDENT') {
          if ((await academic.findEnrollment(actor.profileId, termId))?.MaLop !== classId) fail('FORBIDDEN', 'Class outside enrollment')
          return { group, size: (await academic.roster(classId, termId)).length,
            homeroom: await admin.classHomeroom(classId), teachers: await admin.teachingForClass(classId, termId) }
        }
        if (actor.role === 'TEACHER' && !canReadClass(await teacherScope(context, termId), classId)) fail('FORBIDDEN', 'Class outside assignment')
        return { group, students: await academic.roster(classId, termId) }
      })
    },
    enroll(actor, classId, termId, studentIds) {
      return run(actor, adminOnly, async ({ academic, audit }) => {
        if (!Array.isArray(studentIds) || !studentIds.length) fail('INVALID_INPUT', 'Expected a nonempty roster batch')
        const selected = studentIds.map(value => id(value, 'student')).sort((a, b) => a - b)
        if (new Set(selected).size !== selected.length) fail('DUPLICATE', 'Duplicate student in enrollment batch')
        const group = await classTerm(academic, classId, termId, { write: true, countRoster: true })
        if (selected.length + group.rosterCount > group.SiSoToiDa) fail('RULE_VIOLATION', 'Class capacity exceeded')
        for (const studentId of selected) {
          required(await academic.lockStudent(studentId), 'Student not found')
          if (await academic.lockEnrollment(studentId, termId)) fail('DUPLICATE', 'Student already enrolled in this term')
        }
        for (const studentId of selected) {
          await academic.addEnrollment({ studentId, classId, termId, yearId: group.MaNamHoc })
          await audit({ resource: 'enrollment', resourceId: studentId + ':' + termId, action: 'assign', after: { studentId, classId, termId } })
        }
        return { classId, termId, studentIds: selected }
      }, { write: true })
    },
  }
}
