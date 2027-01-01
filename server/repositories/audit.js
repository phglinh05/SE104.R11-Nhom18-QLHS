import { scoreDecimal } from './scores.js'
import { requireTransaction } from './transaction.js'

const fields = {
  grade: ['scores'],
  enrollment: ['studentId', 'classId', 'termId'],
  teaching: ['teacherId'],
  homeroom: ['teacherId'],
  account: ['locked'],
  studentProfile: ['version'],
  teacherProfile: ['version', 'active'],
  subject: ['version', 'active'],
  class: ['version', 'active'],
  policy: ['minAge', 'maxAge', 'capacity', 'subjectPass', 'semesterPass', 'minScore', 'maxScore', 'scoreTypes'],
  report: ['reportId'],
  schoolYear: ['startYear'],
  permission: ['level'],
  term: ['closed', 'subjectPass', 'semesterPass'],
}
const actions = new Set(['create', 'update', 'assign', 'unassign', 'lock', 'unlock', 'snapshot', 'delete', 'leave', 'return', 'close', 'reopen',
  'graduate', 'ungraduate'])
// Điểm thành phần theo loại điểm: { '15PHUT': ['8.00', null] }
function checkScores(value) {
  for (const list of Object.values(value)) list.forEach(scoreDecimal)
}
function checkScoreTypes(value) {
  for (const { code, columns, weight, ...rest } of value) {
    if (typeof code !== 'string' || !Number.isSafeInteger(columns) || Object.keys(rest).length) throw new TypeError('Invalid audit value')
    scoreDecimal(weight)
  }
}
function auditPayload(resource, values) {
  if (values == null) return null
  for (const [key, value] of Object.entries(values)) {
    if (!fields[resource].includes(key)) throw new TypeError('Invalid audit field')
    if (key === 'scores') checkScores(value)
    else if (key === 'scoreTypes') checkScoreTypes(value)
    else if (['subjectPass', 'semesterPass', 'minScore', 'maxScore'].includes(key)) scoreDecimal(value)
    else if (['locked', 'active', 'closed'].includes(key) ? typeof value !== 'boolean' : value !== null && (!Number.isSafeInteger(value) || value < 0)) {
      throw new TypeError('Invalid audit value')
    }
  }
  return JSON.stringify(values)
}

export async function appendAudit(db, { actorId = null, action, resource, resourceId, correlationId = null, before, after }) {
  requireTransaction(db)
  if (!Object.hasOwn(fields, resource) || !actions.has(action) || !/^\d+(?:[:/]\d+)*$/u.test(resourceId ?? '') ||
      (correlationId !== null && !/^[a-zA-Z0-9_-]{1,64}$/u.test(correlationId))) throw new TypeError('Invalid audit identity')
  await db.execute(`INSERT INTO NHATKYNGHIEPVU (MaTaiKhoan,HanhDong,LoaiTaiNguyen,KhoaTaiNguyen,TuongQuan,Truoc,Sau)
    VALUES (?,?,?,?,?,?,?)`, [actorId, action, resource, String(resourceId), correlationId, auditPayload(resource, before), auditPayload(resource, after)])
}
