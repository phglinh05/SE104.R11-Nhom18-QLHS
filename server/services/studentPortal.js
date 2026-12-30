import { fail, id, required } from './foundation.js'
import { provisionalStatus, semesterAverage, subjectAverage, termPolicy } from './results.js'
import { pickTerm, pickYear } from './adminDirectory.js'
import { adminDirectoryRepository } from '../repositories/adminDirectory.js'

// Các màn của học sinh (chỉ đọc). Học sinh chỉ xem được dữ liệu của mình, admin xem được tất cả.
// Giáo viên xem qua grades.studentResults và students.classView.

const readers = ['ADMIN', 'STUDENT']
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(new Date())

function selfOnly(actor, studentId) {
  id(studentId, 'student')
  if (actor.role === 'STUDENT' && studentId !== actor.profileId) fail('FORBIDDEN', 'Student self access only')
}

const toNumber = value => (value == null ? null : Number(value))
const fraction = value => (value === null ? null : value.numerator / value.denominator)

function termRows(history) {
  return history.map(row => ({
    termId: row.MaHocKy, number: row.SoKy, yearId: row.MaNamHoc, yearStart: row.NamBatDau, classId: row.MaLop, className: row.TenLop,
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

function progressOf(results) {
  return {
    total: results.subjects.length,
    complete: results.subjects.filter(subject => subject.average !== null).length,
    entered: results.subjects.filter(subject => subject.shortScore !== null || subject.periodScore !== null).length,
  }
}

// Không chọn kỳ thì lấy kỳ đang diễn ra của năm học gần nhất mà học sinh có xếp lớp.
async function defaultTerm(db, terms, day) {
  if (!terms.length) return null
  // Đã xếp lớp trước cho năm học mới thì vẫn xem năm đang học cho tới khi năm mới bắt đầu.
  const directory = adminDirectoryRepository(db)
  const year = pickYear((await directory.years()).filter(item => terms.some(row => row.yearId === item.MaNamHoc)), day)
  const mine = terms.filter(row => row.yearId === year?.MaNamHoc)
  const current = year && pickTerm(await directory.terms(year.MaNamHoc), day)
  return (mine.find(row => row.termId === current?.MaHocKy) ?? mine[0] ?? terms[0]).termId
}

export function studentPortalServices(run, clock = today) {
  return {
    // các kỳ đã xếp lớp, kỳ mới nhất trước
    terms(actor, studentId) {
      return run(actor, readers, async ({ academic }) => {
        selfOnly(actor, studentId)
        required(await academic.findStudent(studentId), 'Student not found')
        return termRows(await academic.enrollmentHistory(studentId))
      })
    },

    results(actor, studentId, termId) {
      return run(actor, readers, async context => {
        selfOnly(actor, studentId)
        required(await context.academic.findStudent(studentId), 'Student not found')
        return resultsFor(context, studentId, termId)
      })
    },

    // Trang chủ, Lớp của tôi và Hồ sơ cá nhân dùng chung dữ liệu này. Học sinh lấy từ phiên, không nhận ID.
    dashboard(actor, termId = null) {
      return run(actor, ['STUDENT'], async context => {
        const { academic, admin } = context
        const student = required(await academic.findStudent(actor.profileId), 'Student not found')
        const account = await admin.findAccountById(actor.accountId)
        const terms = termRows(await academic.enrollmentHistory(student.MaHocSinh))
        const base = {
          student: { id: student.MaHocSinh, name: student.HoTen, gender: student.GioiTinh, birth: student.NgaySinh,
            address: student.DiaChi, email: student.Email },
          account: { username: account.TenDangNhap, email: account.Email },
          terms,
        }
        const chosen = termId === null ? await defaultTerm(context.db, terms, clock()) : id(termId, 'term')
        if (chosen === null) return { ...base, termId: null, class: null, results: null, progress: null, termProgress: [] }

        const results = await resultsFor(context, student.MaHocSinh, chosen)
        const enrollment = terms.find(row => row.termId === chosen) ?? null
        let group = null
        if (enrollment) {
          const found = await academic.findClass(enrollment.classId)
          const homeroom = await admin.classHomeroom(enrollment.classId)
          group = {
            id: enrollment.classId, name: enrollment.className, level: found?.TenKhoi ?? null,
            size: (await academic.roster(enrollment.classId, chosen)).length,
            homeroom: homeroom?.HoTen ?? null,
            teachers: (await admin.teachingForClass(enrollment.classId, chosen))
              .map(row => ({ subjectId: row.MaMonHoc, subject: row.TenMonHoc, teacher: row.HoTen })),
          }
        }
        // Tiến độ các học kỳ cùng năm học với kỳ đang xem
        const termProgress = []
        for (const row of terms.filter(item => item.yearStart === results.term.yearStart).reverse()) {
          const view = row.termId === chosen ? results : await resultsFor(context, student.MaHocSinh, row.termId)
          termProgress.push({ termId: row.termId, number: row.number, ...progressOf(view) })
        }
        return { ...base, termId: chosen, class: group, results, progress: progressOf(results), termProgress }
      })
    },
  }
}
