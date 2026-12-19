import { fail, id, required } from './foundation.js'
import { provisionalStatus, semesterAverage, subjectAverage, termPolicy } from './results.js'

// Các màn của học sinh (chỉ đọc). Học sinh chỉ xem được dữ liệu của mình, admin xem được tất cả.
// Giáo viên xem qua grades.studentResults và students.classView.

const readers = ['ADMIN', 'STUDENT']

function selfOnly(actor, studentId) {
  id(studentId, 'student')
  if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
}

const toNumber = value => (value == null ? null : Number(value))
const fraction = value => (value === null ? null : value.numerator / value.denominator)

function termRows(history) {
  return history.map(row => ({
    termId: row.MaHocKy, number: row.SoKy, yearStart: row.NamBatDau, classId: row.MaLop, className: row.TenLop,
  }))
}

async function resultsFor({ academic, admin }, studentId, termId) {
  const term = required(await academic.findTerm(id(termId, 'term')), 'Term not found')
  const policy = termPolicy(term, await admin.currentPolicy())
  const rows = await academic.results(studentId, termId)
  const averages = rows.map(subjectAverage)
  const subjects = rows.map((row, index) => ({
    id: row.MaMonHoc,
    name: row.TenMonHoc,
    shortScore: toNumber(row.Diem15Phut),
    periodScore: toNumber(row.Diem1Tiet),
    average: fraction(averages[index]),
    status: provisionalStatus(averages[index], policy),
  }))
  const semester = semesterAverage(averages)
  const counts = { passed: 0, failed: 0, missing: 0 }
  for (const subject of subjects) counts[subject.status]++
  return {
    term: { id: term.MaHocKy, number: term.SoKy, yearStart: term.NamBatDau, closed: Boolean(term.DaChot) },
    policy: { subjectPass: Number(policy.subjectPass), semesterPass: Number(policy.semesterPass) },
    subjects,
    counts,
    semester: { average: fraction(semester), status: provisionalStatus(semester, policy, semester === null ? null : averages) },
  }
}

export function studentPortalServices(run) {
  return {
    // các kỳ đã xếp lớp, kỳ mới nhất trước
    terms(actor, studentId) {
      return run(actor, readers, async ({ academic }) => {
        selfOnly(actor, studentId)
        required(await academic.findStudent(studentId), 'Student not found')
        return termRows(await academic.enrollmentHistory(studentId))
      })
    },

    profile(actor, studentId) {
      return run(actor, readers, async ({ academic, admin }) => {
        selfOnly(actor, studentId)
        const student = required(await academic.findStudent(studentId), 'Student not found')
        const [current] = termRows(await academic.enrollmentHistory(studentId))
        const account = actor.role === 'STUDENT' ? await admin.findAccountById(actor.accountId) : null
        return {
          id: student.MaHocSinh, name: student.HoTen, gender: student.GioiTinh, birth: student.NgaySinh,
          address: student.DiaChi, email: student.Email,
          currentClass: current ? { id: current.classId, name: current.className, termId: current.termId } : null,
          account: account && { username: account.TenDangNhap, email: account.Email, locked: Boolean(account.BiKhoa) },
        }
      })
    },

    results(actor, studentId, termId) {
      return run(actor, readers, async context => {
        selfOnly(actor, studentId)
        required(await context.academic.findStudent(studentId), 'Student not found')
        return resultsFor(context, studentId, termId)
      })
    },

    dashboard(actor, termId = null) {
      return run(actor, ['STUDENT'], async context => {
        const { academic, admin } = context
        const student = required(await academic.findStudent(actor.profileId), 'Student not found')
        const terms = termRows(await academic.enrollmentHistory(student.MaHocSinh))
        const chosen = termId === null ? terms[0]?.termId ?? null : id(termId, 'term')
        const base = { student: { id: student.MaHocSinh, name: student.HoTen }, terms }
        if (chosen === null) return { ...base, class: null, results: null, progress: null }

        const enrollment = terms.find(row => row.termId === chosen) ?? null
        const homeroom = enrollment ? await admin.classHomeroom(enrollment.classId) : null
        const results = await resultsFor(context, student.MaHocSinh, chosen)
        return {
          ...base,
          class: enrollment && { id: enrollment.classId, name: enrollment.className, homeroom: homeroom?.HoTen ?? null },
          results,
          progress: {
            total: results.subjects.length,
            complete: results.subjects.filter(subject => subject.average !== null).length,
            entered: results.subjects.filter(subject => subject.shortScore !== null || subject.periodScore !== null).length,
          },
        }
      })
    },
  }
}
