import { fail, id, required } from './foundation.js'
import { provisionalStatus, rounded, semesterAverage, subjectAverage, termPolicy } from './results.js'
import { pickTerm, pickYear } from './adminDirectory.js'
import { judgeStudents } from './schoolYear.js'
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
    finalScore: toNumber(row.DiemCuoiKy),
    shortScores: row.CacDiem15Phut, periodScores: row.CacDiem1Tiet,
    average: rounded(averages[index]),
    status: provisionalStatus(averages[index], policy),
  }))
  const semester = semesterAverage(averages)
  const counts = { passed: 0, failed: 0, missing: 0 }
  for (const subject of subjects) counts[subject.status]++
  return {
    term: { id: term.MaHocKy, number: term.SoKy, finalRequired: Boolean(term.TinhDiemCuoiKy), multiScores: Boolean(term.TinhDiemCuoiKy && term.NhieuCotDiem), yearStart: term.NamBatDau, closed: Boolean(term.DaChot) },
    policy: { subjectPass: Number(policy.subjectPass), semesterPass: Number(policy.semesterPass) },
    subjects,
    counts,
    semester: { average: rounded(semester), status: provisionalStatus(semester, policy, semester === null ? null : averages) },
  }
}

function progressOf(results) {
  return {
    total: results.subjects.length,
    complete: results.subjects.filter(subject => subject.average !== null).length,
    entered: results.subjects.filter(subject => subject.shortScore !== null || subject.periodScore !== null || subject.finalScore !== null || [subject.shortScores, subject.periodScores].some(scores => scores?.some(value => value != null && value !== '-'))).length,
  }
}

// Không chọn kỳ thì lấy kỳ đang diễn ra của năm học gần nhất mà học sinh có xếp lớp.
// `current` là lần xếp lớp của đúng kỳ đang diễn ra, dùng cho "Lớp hiện tại" dù đang xem kỳ hay năm khác.
async function currentTerms(db, terms, day) {
  if (!terms.length) return { shown: null, current: null }
  // Đã xếp lớp trước cho năm học mới thì vẫn xem năm đang học cho tới khi năm mới bắt đầu.
  const directory = adminDirectoryRepository(db)
  const year = pickYear((await directory.years()).filter(item => terms.some(row => row.yearId === item.MaNamHoc)), day)
  const mine = terms.filter(row => row.yearId === year?.MaNamHoc)
  const current = year && pickTerm(await directory.terms(year.MaNamHoc), day)
  const enrolled = mine.find(row => row.termId === current?.MaHocKy) ?? null
  return { shown: (enrolled ?? mine[0] ?? terms[0]).termId, current: enrolled }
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
        const { shown, current } = await currentTerms(context.db, terms, clock())
        base.currentClass = current && { id: current.classId, name: current.className,
          level: (await academic.findClass(current.classId))?.TenKhoi ?? null,
          homeroom: (await admin.classHomeroom(current.classId))?.HoTen ?? null }
        const chosen = termId === null ? shown : id(termId, 'term')
        if (chosen === null) return { ...base, termId: null, class: null, results: null, progress: null, termProgress: [], yearResult: null }

        const results = await resultsFor(context, student.MaHocSinh, chosen)
        // Kết quả cả năm của năm học đang xem, cùng cách xét với màn Xét lên lớp của Admin
        const verdict = (await judgeStudents(context, results.term.yearStart + 1, [student.MaHocSinh])).get(student.MaHocSinh)
        const yearResult = verdict?.startYear === results.term.yearStart ? { outcome: verdict.outcome, nextLevel: verdict.nextLevel } : null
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
        return { ...base, termId: chosen, class: group, results, progress: progressOf(results), termProgress, yearResult }
      })
    },
  }
}
