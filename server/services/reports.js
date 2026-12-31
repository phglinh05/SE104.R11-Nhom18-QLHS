import { createHash } from 'node:crypto'
import { reportRepository } from '../repositories/reports.js'
import { adminOnly, canReadClass, classTerm, fail, id, object, pagination, required, teacherScope } from './foundation.js'
import { provisionalStatus, semesterAverage, subjectAverage, termPolicy } from './results.js'

function criteria(input) {
  const { type, termId, subjectId, classId = null, level = null } = object(input)
  if (!['subject', 'semester'].includes(type) || (type === 'semester' && subjectId != null)) fail('INVALID_INPUT', 'Invalid report type or subject')
  if (level !== null && (classId !== null || !/^\d{1,10}$/u.test(level))) fail('INVALID_INPUT', 'Invalid grade level')
  return { type, termId: id(termId, 'term'), classId: classId === null ? null : id(classId, 'class'),
    subjectId: type === 'subject' ? id(subjectId, 'subject') : null, ...(level === null ? {} : { level }) }
}

function percentage(passed, size) {
  if (!size) return null
  const hundredths = Math.floor((20000 * passed + size) / (2 * size))
  return Math.floor(hundredths / 100) + '.' + String(hundredths % 100).padStart(2, '0')
}

async function calculate(context, filter) {
  const { academic, admin } = context
  const { type, termId, classId, subjectId, level = null } = filter
  const term = required(await academic.findTerm(termId), 'Term not found')
  if (classId !== null) await classTerm(academic, classId, termId)
  const policy = termPolicy(term, context.policy ?? await admin.currentPolicy())
  const offered = await academic.termSubjects(termId)
  const subjects = type === 'subject' ? offered.filter(row => row.MaMonHoc === subjectId) :
    offered.filter(row => row.TinhVaoTongKet)
  if (!subjects.length) fail('INVALID_CONTEXT', 'Applicable subject set is empty')
  const classes = (await academic.reportClasses(term.MaNamHoc, classId)).filter(group => level === null || group.TenKhoi === level)
  if (!classes.length) fail('INVALID_CONTEXT', 'No classes in report context')
  const aggregates = new Map()
  for (const grade of await academic.reportGrades(termId, classId, subjectId)) {
    let members = aggregates.get(grade.MaLop)
    if (!members) aggregates.set(grade.MaLop, members = new Map())
    const scores = members.get(grade.MaHocSinh) ?? []
    scores.push(subjectAverage(grade))
    members.set(grade.MaHocSinh, scores)
  }
  const rows = classes.map(group => {
    const members = aggregates.get(group.MaLop) ?? new Map()
    let passed = 0
    let missing = 0
    for (const values of members.values()) {
      const average = type === 'semester' ? semesterAverage(values) : values[0]
      const status = provisionalStatus(average, policy, type === 'semester' ? values : null)
      if (status === 'passed') passed++
      if (status === 'missing') missing++
    }
    return { classId: group.MaLop, className: group.TenLop, level: group.TenKhoi,
      size: members.size, passed, missing, passRate: percentage(passed, members.size) }
  })
  return { yearId: term.MaNamHoc, termId, yearLabel: term.NamBatDau + '–' + (term.NamBatDau + 1),
    termLabel: 'Học kỳ ' + term.SoKy, subjectId, subjectName: type === 'subject' ? subjects[0].TenMonHoc : null,
    subjects: subjects.map(row => ({ id: row.MaMonHoc, name: row.TenMonHoc })),
    levelLabel: level, ...policy, rows, classification: 'PENDING_APPROVAL' }
}

function checkTeacherReport(scope, filter) {
  if (filter.classId === null) fail('FORBIDDEN', 'Teacher reports require an authorized class')
  const allowed = filter.type === 'semester' ? scope.homerooms.some(group => group.MaLop === filter.classId) :
    canReadClass(scope, filter.classId, filter.subjectId)
  if (!allowed) fail('FORBIDDEN', 'Report outside assignment')
}

export function reportServices(run, { fixtureSnapshots = false } = {}) {
  return {
    preview(actor, input) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        const filter = criteria(input)
        if (actor.role === 'TEACHER') checkTeacherReport(await teacherScope(context, filter.termId), filter)
        return calculate(context, filter)
      })
    },
    createSnapshot(actor, input) {
      return run(actor, adminOnly, async context => {
        const filter = criteria(input)
        const key = input.key
        if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/u.test(key)) fail('INVALID_INPUT', 'Invalid snapshot request key')
        const repo = reportRepository(context.db)
        // Nhóm đã duyệt lưu báo cáo chính thức theo công thức hiện hành (19/12/2026).
        const term = await context.academic.findTerm(filter.termId)
        const formulaVersion = term?.TinhDiemCuoiKy && term.NhieuCotDiem ? 'round2-columns-v3' : term?.TinhDiemCuoiKy ? 'round2-final3-v2' : fixtureSnapshots && await repo.databaseName() === 'tssis_test' ? 'fixture-round2-v1' : 'round2-v1'
        const fingerprint = createHash('sha256').update(JSON.stringify([filter, formulaVersion])).digest()
        const existing = await repo.request(filter.type, actor.accountId, key)
        if (existing) {
          if (!existing.DauVanTay.equals(fingerprint)) fail('CONFLICT', 'Snapshot key refers to another request')
          return { id: existing.id, created: false }
        }
        const { rows, ...header } = await calculate(context, filter)
        return repo.insertSnapshot(filter.type, { ...header, key, fingerprint, actorId: actor.accountId,
          correlationId: actor.correlationId, formulaVersion }, rows)
      }, { write: true })
    },
    readSnapshot(actor, type, reportId) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        if (!['subject', 'semester'].includes(type)) fail('INVALID_INPUT', 'Invalid report type')
        id(reportId, 'report')
        const repo = reportRepository(context.db)
        if (actor.role === 'ADMIN') return required(await repo.readSnapshot(type, reportId), 'Report not found')
        const report = required(await repo.context(type, reportId), 'Report not found')
        const scope = await teacherScope(context, report.MaHocKy)
        const classIds = new Set(scope.homerooms.map(row => row.MaLop))
        if (type === 'subject') for (const slot of scope.slots) if (slot.MaMonHoc === report.MaMonHoc) classIds.add(slot.MaLop)
        return required(await repo.readSnapshot(type, reportId, [...classIds]), 'Report not found in assignment scope')
      })
    },
    listSnapshots(actor, input) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        // Subject filters may be omitted in the Admin inventory.
        object(input)
        const filter = input.type === 'subject' && input.subjectId == null && actor.role === 'ADMIN'
          ? { type: 'subject', termId: id(input.termId, 'term'), classId: input.classId == null ? null : id(input.classId, 'class'), subjectId: null }
          : criteria(input)
        const page = pagination(input)
        required(await context.academic.findTerm(filter.termId), 'Term not found')
        if (actor.role === 'TEACHER') checkTeacherReport(await teacherScope(context, filter.termId), filter)
        return reportRepository(context.db).listSnapshots(filter.type, { termId: filter.termId,
          subjectId: filter.subjectId ?? undefined, classIds: filter.classId === null ? undefined : [filter.classId], ...page })
      })
    },
  }
}
