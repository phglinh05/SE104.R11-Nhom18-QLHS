import { adminOnly, allRoles, canReadClass, classTerm, decimal, fail, id, object, requireActiveOffering, required, teacherScope } from './foundation.js'
import { teacherPermissionRepository } from '../repositories/teacherPermissions.js'
import { semesterAverage, subjectAverage } from './results.js'

// { mã loại điểm: [điểm từng lần] }, ô trống là null
function readScores(value) {
  return Object.fromEntries(Object.entries(object(value)).map(([code, list]) => {
    if (!Array.isArray(list)) fail('INVALID_INPUT', 'Expected a list of scores for each score type')
    return [code, list.map(item => decimal(item, { nullable: true }))]
  }))
}

const fillColumns = (scores, types) => Object.fromEntries(types.map(({ MaLoaiDiem, SoCot }) =>
  [MaLoaiDiem, Array.from({ length: SoCot }, (_, index) => scores[MaLoaiDiem]?.[index] ?? null)]))

// Loại điểm không gửi lên thì giữ điểm cũ. Điểm mới phải đúng số cột của học kỳ và nằm trong thang điểm hiện hành.
function mergeScores(previous, incoming, types, { DiemToiThieu, DiemToiDa }) {
  for (const [code, list] of Object.entries(incoming)) {
    const type = types.find(row => row.MaLoaiDiem === code)
    if (!type || list.length > type.SoCot) fail('INVALID_CONTEXT', 'Score columns do not match the term')
    for (const [index, value] of list.entries()) {
      if (value === null || value === (previous[code]?.[index] ?? null)) continue
      if (Number(value) < Number(DiemToiThieu) || Number(value) > Number(DiemToiDa)) fail('RULE_VIOLATION', 'Score is outside the current range')
    }
  }
  return fillColumns({ ...previous, ...incoming }, types)
}

export function gradeServices(run) {
  return {
    gradebook(actor, classId, termId, subjectId) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        const { academic, admin } = context
        id(subjectId, 'subject')
        const { LoaiDiem } = await classTerm(academic, classId, termId)
        required(await admin.subjectInTerm(termId, subjectId), 'Subject not offered in this term')
        if (actor.role === 'TEACHER' && !canReadClass(await teacherScope(context, termId), classId, subjectId)) {
          fail('FORBIDDEN', 'Gradebook outside assignment')
        }
        const header = await academic.gradebookHeader({ classId, termId, subjectId })
        const rows = await academic.gradebook(classId, termId, subjectId)
        return { version: header?.PhienBan ?? 0, rows: rows.map(row => ({ ...row, average: subjectAverage(row, LoaiDiem) })) }
      })
    },
    save(actor, input) {
      return run(actor, [...adminOnly, 'TEACHER'], async ({ academic, admin, audit, db, policy }) => {
        const { classId, termId, subjectId, version, grades } = object(input)
        id(subjectId, 'subject')
        if (version !== 0) id(version, 'version')
        if (!Array.isArray(grades) || !grades.length) fail('INVALID_INPUT', 'Expected a nonempty grade batch')
        const entries = grades.map(row => ({
          studentId: id(object(row).studentId, 'student'),
          scores: readScores(row.scores),
        })).sort((a, b) => a.studentId - b.studentId)
        if (new Set(entries.map(row => row.studentId)).size !== entries.length) fail('DUPLICATE', 'Duplicate student in grade batch')
        const group = await classTerm(academic, classId, termId, { write: true })
        await requireActiveOffering(admin, termId, subjectId)
        const slot = { classId, termId, subjectId }
        if (actor.role === 'TEACHER' && (await admin.lockTeaching(slot))?.MaGiaoVien !== actor.profileId &&
            (await teacherPermissionRepository(db).lockSlot({ ...slot, teacherId: actor.profileId }))?.LoaiQuyen !== 'NHAP_DIEM') {
          fail('FORBIDDEN', 'Teaching assignment is required for this gradebook')
        }
        const types = (await academic.findTerm(termId)).LoaiDiem.filter(type => type.SoCot > 0)
        const current = await academic.gradebookHeader(slot)
        if ((current?.PhienBan ?? 0) !== version) fail('CONFLICT', 'Gradebook version changed')
        const roster = new Map((await academic.gradebook(classId, termId, subjectId)).map(row => [row.MaHocSinh, row]))
        const changes = entries.map(row => {
          const previous = roster.get(row.studentId)
          if (!previous) fail('INVALID_CONTEXT', 'Student is outside the term roster')
          return { ...row, previous: fillColumns(previous.Diem, types), scores: mergeScores(previous.Diem, row.scores, types, policy) }
        }).filter(row => JSON.stringify(row.previous) !== JSON.stringify(row.scores))
        if (!changes.length) return { gradebookId: current?.MaBangDiem ?? null, version }
        const gradebookId = current?.MaBangDiem ?? await academic.insertGradebook({ ...slot, yearId: group.MaNamHoc })
        if (current) await academic.advanceGradebook(gradebookId, version)
        for (const { studentId, scores, previous } of changes) {
          await academic.writeGrade({ studentId, scores, classId, termId, gradebookId })
          await audit({ resource: 'grade', resourceId: gradebookId + ':' + studentId, action: 'update',
            before: { scores: previous }, after: { scores } })
        }
        return { gradebookId, version: version + 1 }
      }, { write: true })
    },
    studentResults(actor, studentId, termId) {
      return run(actor, allRoles, async context => {
        const { academic } = context
        id(studentId, 'student')
        if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
        const { LoaiDiem } = required(await academic.findTerm(id(termId, 'term')), 'Term not found')
        const membership = await academic.findEnrollment(studentId, termId)
        if (actor.role === 'TEACHER') {
          const scope = await teacherScope(context, termId)
          if (!membership || !canReadClass(scope, membership.MaLop)) fail('FORBIDDEN', 'Student outside assignment')
          const isHomeroom = scope.homerooms.some(group => group.MaLop === membership.MaLop)
          if (!isHomeroom) {
            const subjects = scope.slots.filter(slot => slot.MaLop === membership.MaLop).map(slot => slot.MaMonHoc)
            const rows = await academic.results(studentId, termId, subjects)
            return { rows: rows.map(row => ({ ...row, average: subjectAverage(row, LoaiDiem) })), semester: null }
          }
        } else required(await academic.findStudent(studentId), 'Student not found')
        const rows = (await academic.results(studentId, termId)).map(row => ({ ...row, average: subjectAverage(row, LoaiDiem) }))
        return { rows, semester: semesterAverage(rows.map(row => row.average)) }
      })
    },
  }
}
