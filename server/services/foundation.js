import { academicRepository } from '../repositories/academic.js'
import { administrationRepository } from '../repositories/administration.js'
import { appendAudit } from '../repositories/audit.js'
import { scoreDecimal } from '../repositories/scores.js'
import { teacherPermissionRepository } from '../repositories/teacherPermissions.js'
import { databaseErrorKind, inTransaction } from '../repositories/transaction.js'

export class BusinessError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'BusinessError'
    this.code = code
  }
}

export function fail(code, message) {
  throw new BusinessError(code, message)
}

export function required(row, message) {
  return row ?? fail('NOT_FOUND', message)
}

export function object(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('INVALID_INPUT', 'Expected an object')
  return value
}

export function id(value, field = 'id') {
  if (!Number.isInteger(value) || value < 1 || value > 4294967295) fail('INVALID_INPUT', 'Invalid ' + field)
  return value
}

export function text(value, limit, field, allowEmpty = false) {
  if (typeof value !== 'string' || (!allowEmpty && !value.trim()) || [...value.trim()].length > limit) {
    fail('INVALID_INPUT', 'Invalid ' + field)
  }
  return value.trim()
}

export function email(value) {
  const clean = text(value, 254, 'email')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(clean)) fail('INVALID_INPUT', 'Invalid email')
  return clean
}

export function date(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value) || Number(value.slice(0, 4)) < 1000) fail('INVALID_INPUT', 'Invalid ' + field)
  const instant = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 10) !== value) fail('INVALID_INPUT', 'Invalid ' + field)
  return value
}

export function decimal(value, { nullable = false } = {}) {
  if (nullable && value === null) return null
  if (typeof value !== 'string') fail('INVALID_INPUT', 'Expected decimal text')
  try {
    scoreDecimal(value)
    const [whole, fraction = ''] = value.split('.')
    return whole + '.' + fraction.padEnd(2, '0')
  } catch {
    fail('INVALID_INPUT', 'Expected a score between 0 and 10 with at most two decimal places')
  }
}

export function pagination({ limit = 25, offset = 0 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0) fail('INVALID_INPUT', 'Invalid pagination')
  return { limit, offset }
}

export function normalizeName(name) {
  return name.trim().replace(/\s+/gu, ' ').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('vi').replaceAll('đ', 'd')
}

const actors = new WeakSet()
const roles = ['ADMIN', 'TEACHER', 'STUDENT']
// The trusted server adapter constructs this only after authentication. Tests may inject known fixtures.
export function trustedActor({ accountId, role, profileId = null, correlationId = null }) {
  id(accountId, 'account')
  if (!roles.includes(role)) fail('FORBIDDEN', 'Unknown role')
  if (role === 'ADMIN' ? profileId !== null : !Number.isInteger(profileId) || profileId < 1) fail('FORBIDDEN', 'Invalid actor profile')
  if (correlationId !== null && (typeof correlationId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/u.test(correlationId))) fail('INVALID_INPUT', 'Invalid correlation ID')
  const actor = Object.freeze({ accountId, role, profileId, correlationId })
  actors.add(actor)
  return actor
}

function mapFailure(error) {
  if (error instanceof BusinessError) throw error
  const kind = databaseErrorKind(error)
  if (kind === 'duplicate') fail('DUPLICATE', 'Resource already exists')
  if (['conflict', 'deadlock', 'lockTimeout', 'referenced'].includes(kind)) fail('CONFLICT', 'Resource state changed')
  if (kind === 'invalidReference') fail('INVALID_CONTEXT', 'Referenced resource changed')
  if (kind === 'constraint') fail('RULE_VIOLATION', 'Database integrity rule rejected the operation')
  throw new BusinessError('DATABASE_FAILURE', 'Persistence operation failed')
}

export function businessContext(pool) {
  return async function run(actor, allowed, work, { write = false, exclusive = false } = {}) {
    if (!actors.has(actor) || !allowed.includes(actor.role)) fail('FORBIDDEN', 'Operation outside role scope')
    try {
      return await inTransaction(pool, async db => {
        const academic = academicRepository(db)
        const admin = administrationRepository(db)
        const policy = write ? await admin.currentPolicy(exclusive ? 'exclusive' : 'shared') : null
        if (write && !policy) fail('INVALID_CONTEXT', 'Current regulations are missing')
        const account = await admin.findAccountById(actor.accountId, write)
        const link = actor.role === 'TEACHER' ? account?.MaGiaoVien : actor.role === 'STUDENT' ? account?.MaHocSinh : null
        if (!account || account.BiKhoa || account.VaiTro !== actor.role || link !== actor.profileId) fail('FORBIDDEN', 'Actor is no longer authorized')
        if (actor.role === 'TEACHER' && !(await admin.findTeacher(link, write))?.HoatDong) fail('FORBIDDEN', 'Teacher is inactive')
        const audit = event => appendAudit(db, { ...event, actorId: actor.accountId, correlationId: actor.correlationId })
        return work({ academic, admin, db, policy, audit, actor })
      }, { readOnly: !write })
    } catch (error) {
      return mapFailure(error)
    }
  }
}

export const adminOnly = ['ADMIN']
export const allRoles = roles

export async function classTerm(academic, classId, termId, { write = false, countRoster = false } = {}) {
  id(classId, 'class')
  id(termId, 'term')
  if (write) {
    const context = await academic.lockClassTerm(classId, termId, { countRoster })
    if (!context || context.DaChot || !context.HoatDong) fail('INVALID_CONTEXT', 'Expected an open term and active class in the same year')
    return context
  }
  const term = required(await academic.findTerm(termId), 'Term not found')
  const group = required(await academic.findClass(classId), 'Class not found')
  if (term.MaNamHoc !== group.MaNamHoc) fail('INVALID_CONTEXT', 'Class and term are in different years')
  return { ...term, ...group }
}

export async function requireActiveOffering(admin, termId, subjectId) {
  if (!(await admin.findSubject(subjectId, true))?.HoatDong ||
      !(await admin.subjectInTerm(termId, subjectId, true))?.TinhVaoTongKet) {
    fail('INVALID_CONTEXT', 'Subject is not active in the term')
  }
}

// Kỳ đã chốt vẫn xem được theo phân công của kỳ đó; mọi thao tác ghi bị classTerm chặn.
// Phạm vi xem của giáo viên = phân công giảng dạy, chủ nhiệm và quyền bổ sung do Admin cấp (`granted`).
export async function teacherScope({ actor, academic, admin, db }, termId) {
  const term = required(await academic.findTerm(id(termId, 'term')), 'Term not found')
  const slots = await academic.teachingSlots(actor.profileId, termId)
  const homerooms = await admin.homeroomClasses(actor.profileId, term.MaNamHoc)
  const grants = await teacherPermissionRepository(db).ofTeacher(actor.profileId, termId)
  for (const { MaLop, TenLop, MaMonHoc, TenMonHoc, MaHocKy } of grants) {
    if (MaMonHoc === null) {
      if (!homerooms.some(row => row.MaLop === MaLop)) homerooms.push({ MaLop, TenLop, granted: true })
    } else if (!slots.some(row => row.MaLop === MaLop && row.MaMonHoc === MaMonHoc)) {
      slots.push({ MaLop, MaMonHoc, MaHocKy, TenLop, TenMonHoc, granted: true })
    }
  }
  return { slots, homerooms, grants }
}

export function canReadClass(scope, classId, subjectId) {
  return scope.homerooms.some(group => group.MaLop === classId) ||
    scope.slots.some(slot => slot.MaLop === classId && (subjectId === undefined || slot.MaMonHoc === subjectId))
}
