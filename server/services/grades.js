import { adminOnly, allRoles, canReadClass, classTerm, decimal, fail, id, object, requireActiveOffering, required, teacherScope } from './foundation.js'
import { teacherPermissionRepository } from '../repositories/teacherPermissions.js'
import { semesterAverage, subjectAverage } from './results.js'

export function gradeServices(run) {
  return {
    gradebook(actor, classId, termId, subjectId) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        const { academic, admin } = context
        id(subjectId, 'subject')
        await classTerm(academic, classId, termId)
        required(await admin.subjectInTerm(termId, subjectId), 'Subject not offered in this term')
        if (actor.role === 'TEACHER' && !canReadClass(await teacherScope(context, termId), classId, subjectId)) {
          fail('FORBIDDEN', 'Gradebook outside assignment')
        }
        const header = await academic.gradebookHeader({ classId, termId, subjectId })
        const rows = await academic.gradebook(classId, termId, subjectId)
        return { version: header?.PhienBan ?? 0, rows: rows.map(row => ({ ...row, average: subjectAverage(row) })) }
      })
    },
    save(actor, input) {
      return run(actor, [...adminOnly, 'TEACHER'], async ({ academic, admin, audit, db }) => {
        const { classId, termId, subjectId, version, grades } = object(input)
        id(subjectId, 'subject')
        if (version !== 0) id(version, 'version')
        if (!Array.isArray(grades) || !grades.length) fail('INVALID_INPUT', 'Expected a nonempty grade batch')
        const entries = grades.map(row => ({
          studentId: id(object(row).studentId, 'student'),
          shortScore: decimal(row.shortScore, { nullable: true }),
          periodScore: decimal(row.periodScore, { nullable: true }),
          finalScore: row.finalScore === undefined ? undefined : decimal(row.finalScore, { nullable: true }),
        })).sort((a, b) => a.studentId - b.studentId)
        if (new Set(entries.map(row => row.studentId)).size !== entries.length) fail('DUPLICATE', 'Duplicate student in grade batch')
        const group = await classTerm(academic, classId, termId, { write: true })
        await requireActiveOffering(admin, termId, subjectId)
        const slot = { classId, termId, subjectId }
        if (actor.role === 'TEACHER' && (await admin.lockTeaching(slot))?.MaGiaoVien !== actor.profileId &&
            (await teacherPermissionRepository(db).lockSlot({ ...slot, teacherId: actor.profileId }))?.LoaiQuyen !== 'NHAP_DIEM') {
          fail('FORBIDDEN', 'Teaching assignment is required for this gradebook')
        }
        const term = await academic.findTerm(termId)
        if (!term.TinhDiemCuoiKy && entries.some(row => row.finalScore != null)) fail('INVALID_CONTEXT', 'Final exam not used in this term')
        const current = await academic.gradebookHeader(slot)
        if ((current?.PhienBan ?? 0) !== version) fail('CONFLICT', 'Gradebook version changed')
        const roster = new Map((await academic.gradebook(classId, termId, subjectId)).map(row => [row.MaHocSinh, row]))
        const changes = entries.map(row => {
          const previous = roster.get(row.studentId)
          if (!previous) fail('INVALID_CONTEXT', 'Student is outside the term roster')
          return { ...row, finalScore: row.finalScore === undefined ? previous.DiemCuoiKy : row.finalScore }
        }).filter(row => {
          const previous = roster.get(row.studentId)
          return previous.Diem15Phut !== row.shortScore || previous.Diem1Tiet !== row.periodScore || previous.DiemCuoiKy !== row.finalScore
        })
        if (!changes.length) return { gradebookId: current?.MaBangDiem ?? null, version }
        const gradebookId = current?.MaBangDiem ?? await academic.insertGradebook({ ...slot, yearId: group.MaNamHoc })
        if (current) await academic.advanceGradebook(gradebookId, version)
        for (const row of changes) {
          const previous = roster.get(row.studentId)
          await academic.writeGrade({ ...row, classId, termId, gradebookId })
          await audit({ resource: 'grade', resourceId: gradebookId + ':' + row.studentId, action: 'update',
            before: { shortScore: previous.Diem15Phut, periodScore: previous.Diem1Tiet, finalScore: previous.DiemCuoiKy },
            after: { shortScore: row.shortScore, periodScore: row.periodScore, finalScore: row.finalScore } })
        }
        return { gradebookId, version: version + 1 }
      }, { write: true })
    },
    studentResults(actor, studentId, termId) {
      return run(actor, allRoles, async context => {
        const { academic } = context
        id(studentId, 'student')
        if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
        required(await academic.findTerm(id(termId, 'term')), 'Term not found')
        const membership = await academic.findEnrollment(studentId, termId)
        if (actor.role === 'TEACHER') {
          const scope = await teacherScope(context, termId)
          if (!membership || !canReadClass(scope, membership.MaLop)) fail('FORBIDDEN', 'Student outside assignment')
          const isHomeroom = scope.homerooms.some(group => group.MaLop === membership.MaLop)
          if (!isHomeroom) {
            const subjects = scope.slots.filter(slot => slot.MaLop === membership.MaLop).map(slot => slot.MaMonHoc)
            const rows = await academic.results(studentId, termId, subjects)
            return { rows: rows.map(row => ({ ...row, average: subjectAverage(row) })), semester: null }
          }
        } else required(await academic.findStudent(studentId), 'Student not found')
        const rows = (await academic.results(studentId, termId)).map(row => ({ ...row, average: subjectAverage(row) }))
        return { rows, semester: semesterAverage(rows.map(row => row.average)) }
      })
    },
  }
}
