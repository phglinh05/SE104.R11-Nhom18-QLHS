import { adminDirectoryRepository } from '../repositories/adminDirectory.js'
import { schoolYearRepository } from '../repositories/schoolYear.js'
import { adminOnly, date, fail, id, object, required } from './foundation.js'
import { provisionalStatus, semesterAverage, subjectAverage, termPolicy } from './results.js'

// BUS cho năm học mới, xét lên lớp, phân lớp và chuyển lớp.
// Quy tắc xét: đủ điểm và đạt mọi học kỳ đã học trong năm (phải có học kỳ II) thì lên lớp; đủ điểm nhưng có kỳ
// chưa đạt thì ở lại khối cũ; còn thiếu điểm thì chưa xét; khối cuối cấp đạt cả năm thì hoàn thành.
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(new Date())

export const leaveReasons = ['Nghỉ học', 'Chuyển trường']

export function outcomeOf(statuses, lastTermStudied, isFinalLevel) {
  if (!lastTermStudied || !statuses.length || statuses.includes('missing')) return 'pending'
  if (statuses.includes('failed')) return 'retained'
  return isFinalLevel ? 'completed' : 'promoted'
}

// Kết quả năm học gần nhất trước năm `startYear` của từng học sinh, kèm khối được xếp ở năm sau.
export async function judgeStudents({ db, academic, admin }, startYear, studentIds = null) {
  const repo = schoolYearRepository(db)
  const directory = adminDirectoryRepository(db)
  const latest = await repo.latestYears(startYear, studentIds)
  const verdicts = new Map()
  if (!latest.length) return verdicts
  const years = await directory.years()
  const levels = (await directory.levels()).map(row => row.TenKhoi).sort((a, b) => Number(a) - Number(b))
  const policy = await admin.currentPolicy()
  for (const begin of new Set(latest.map(row => row.NamBatDau))) {
    const year = years.find(row => row.NamBatDau === begin)
    const terms = await directory.terms(year.MaNamHoc)
    const policies = new Map()
    for (const term of terms) policies.set(term.MaHocKy, termPolicy(await academic.findTerm(term.MaHocKy), policy))
    const students = new Map()
    for (const row of await repo.yearGrades(year.MaNamHoc, latest.filter(item => item.NamBatDau === begin).map(item => item.MaHocSinh))) {
      const byTerm = students.get(row.MaHocSinh) ?? new Map()
      const entry = byTerm.get(row.MaHocKy) ?? { group: row, averages: [] }
      if (row.MaMonHoc !== null) entry.averages.push(subjectAverage(row))
      byTerm.set(row.MaHocKy, entry)
      students.set(row.MaHocSinh, byTerm)
    }
    for (const [studentId, byTerm] of students) {
      const studied = terms.filter(term => byTerm.has(term.MaHocKy)).map(term => {
        const { averages } = byTerm.get(term.MaHocKy)
        const average = semesterAverage(averages)
        return { number: term.SoKy, average: average && average.numerator / average.denominator,
          status: provisionalStatus(average, policies.get(term.MaHocKy), average === null ? null : averages) }
      })
      const last = terms.findLast(term => byTerm.has(term.MaHocKy))
      const { MaLop, TenLop, TenKhoi } = byTerm.get(last.MaHocKy).group
      const next = levels[levels.indexOf(TenKhoi) + 1] ?? null
      const outcome = outcomeOf(studied.map(row => row.status), last === terms.at(-1), next === null)
      verdicts.set(studentId, { startYear: begin, classId: MaLop, className: TenLop, level: TenKhoi, terms: studied, outcome,
        nextLevel: outcome === 'promoted' ? next : outcome === 'retained' ? TenKhoi : null })
    }
  }
  return verdicts
}

async function requireLevel(context, group, studentIds) {
  const year = (await adminDirectoryRepository(context.db).years()).find(row => row.MaNamHoc === group.MaNamHoc)
  for (const verdict of (await judgeStudents(context, year.NamBatDau, studentIds)).values()) {
    if (verdict.outcome === 'pending') fail('RULE_VIOLATION', 'Previous year result is incomplete')
    if (verdict.outcome === 'completed') fail('RULE_VIOLATION', 'Student already completed the final grade')
    if (verdict.nextLevel !== group.TenKhoi) fail('RULE_VIOLATION', 'Class grade does not match the promotion result')
  }
}

// Kỳ chưa chốt và chưa kết thúc của một năm học; năm đã qua thì lấy các kỳ chưa chốt.
async function openTerms(directory, yearId, day) {
  const open = (await directory.terms(yearId)).filter(term => !term.DaChot)
  const terms = open.some(term => term.NgayKetThuc >= day) ? open.filter(term => term.NgayKetThuc >= day) : open
  if (!terms.length) fail('INVALID_CONTEXT', 'No open term in the class year')
  return terms
}

// Xếp học sinh vào lớp cho mọi học kỳ chưa kết thúc của năm học chứa lớp.
export async function placeStudents(context, classId, studentIds, day) {
  const { db, academic, audit } = context
  if (!Array.isArray(studentIds) || !studentIds.length) fail('INVALID_INPUT', 'Expected a nonempty roster batch')
  const selected = studentIds.map(value => id(value, 'student')).sort((a, b) => a - b)
  if (new Set(selected).size !== selected.length) fail('DUPLICATE', 'Duplicate student in enrollment batch')
  const group = required(await academic.findClass(id(classId, 'class')), 'Class not found')
  const terms = await openTerms(adminDirectoryRepository(db), group.MaNamHoc, day)
  await requireLevel(context, group, selected)
  const added = []
  for (const term of terms) {
    const target = await academic.lockClassTerm(group.MaLop, term.MaHocKy, { countRoster: true })
    if (!target || !target.HoatDong) fail('INVALID_CONTEXT', 'Expected an open term and active class in the same year')
    const pending = []
    for (const studentId of selected) {
      if (required(await academic.lockStudent(studentId), 'Student not found').NgayNghi) fail('RULE_VIOLATION', 'Student has left the school')
      const existing = await academic.lockEnrollment(studentId, term.MaHocKy)
      if (existing && existing.MaLop !== group.MaLop) fail('DUPLICATE', 'Student already enrolled in another class this term')
      if (!existing) pending.push(studentId)
    }
    if (pending.length + target.rosterCount > target.SiSoToiDa) fail('RULE_VIOLATION', 'Class capacity exceeded')
    for (const studentId of pending) {
      await academic.addEnrollment({ studentId, classId: group.MaLop, termId: term.MaHocKy, yearId: group.MaNamHoc })
      await audit({ resource: 'enrollment', resourceId: studentId + ':' + term.MaHocKy, action: 'assign',
        after: { studentId, classId: group.MaLop, termId: term.MaHocKy } })
      added.push({ studentId, termId: term.MaHocKy })
    }
  }
  return { classId: group.MaLop, added }
}

export function schoolYearServices(run, clock = today) {
  return {
    // Danh sách xét lên lớp của một năm học và các lớp của năm học kế tiếp (nếu đã tạo).
    promotion(actor, yearId) {
      return run(actor, adminOnly, async context => {
        const directory = adminDirectoryRepository(context.db)
        const years = await directory.years()
        const year = required(years.find(row => row.MaNamHoc === id(yearId, 'year')), 'School year not found')
        const next = years.find(row => row.NamBatDau === year.NamBatDau + 1) ?? null
        // Học sinh đã nghỉ học hoặc chuyển trường không còn trong danh sách xét.
        const names = new Map((await directory.students()).filter(row => !row.NgayNghi).map(row => [row.MaHocSinh, row.HoTen]))
        const enrolled = [...new Set((await directory.enrollments(year.MaNamHoc)).map(row => row.MaHocSinh))].filter(value => names.has(value))
        const verdicts = await judgeStudents(context, year.NamBatDau + 1, enrolled)
        const placed = new Map()
        const sizes = new Map()
        if (next) for (const row of (await directory.enrollments(next.MaNamHoc)).filter(item => item.ConHoc)) {
          placed.set(row.MaHocSinh, row.MaLop)
          const key = row.MaLop + ':' + row.MaHocKy
          sizes.set(key, (sizes.get(key) ?? 0) + 1)
        }
        const sizeOf = classId => Math.max(0, ...[...sizes].filter(([key]) => key.startsWith(classId + ':')).map(([, size]) => size))
        return {
          year: { id: year.MaNamHoc, startYear: year.NamBatDau, end: year.NgayKetThuc },
          nextYear: next && { id: next.MaNamHoc, startYear: next.NamBatDau },
          capacity: (await context.admin.currentPolicy()).SiSoToiDa,
          classes: next ? (await directory.classes(next.MaNamHoc)).filter(row => row.HoatDong)
            .map(row => ({ id: row.MaLop, name: row.TenLop, level: row.TenKhoi, size: sizeOf(row.MaLop) })) : [],
          students: [...verdicts].map(([studentId, verdict]) => ({ id: studentId, name: names.get(studentId),
            className: verdict.className, level: verdict.level, terms: verdict.terms, outcome: verdict.outcome,
            nextLevel: verdict.nextLevel, nextClassId: placed.get(studentId) ?? null })),
        }
      })
    },

    // Phân lớp cho năm học mới: lưu tất cả hoặc không lưu gì.
    placeAll(actor, placements) {
      return run(actor, adminOnly, async context => {
        if (!Array.isArray(placements) || !placements.length) fail('INVALID_INPUT', 'Expected a nonempty roster batch')
        const byClass = new Map()
        for (const item of placements) {
          const classId = id(object(item).classId, 'class')
          byClass.set(classId, [...(byClass.get(classId) ?? []), item.studentId])
        }
        const day = clock()
        const results = []
        for (const classId of [...byClass.keys()].sort((a, b) => a - b)) {
          results.push(await placeStudents(context, classId, byClass.get(classId), day))
        }
        return results
      }, { write: true })
    },

    // Tạo năm học kế tiếp gồm 2 học kỳ, các môn đang áp dụng và (nếu chọn) các lớp giống năm trước.
    createYear(actor, input) {
      return run(actor, adminOnly, async ({ db, audit }) => {
        object(input)
        const start = date(input.start, 'start date')
        const firstEnd = date(input.firstEnd, 'first term end')
        const secondStart = date(input.secondStart, 'second term start')
        const end = date(input.end, 'end date')
        if (typeof input.copyClasses !== 'boolean') fail('INVALID_INPUT', 'Invalid copyClasses')
        const startYear = Number(start.slice(0, 4))
        const latest = (await adminDirectoryRepository(db).years()).at(-1)
        if (latest && startYear !== latest.NamBatDau + 1) fail('RULE_VIOLATION', 'Expected the next school year')
        if (!(start < firstEnd && firstEnd < secondStart && secondStart < end) || Number(end.slice(0, 4)) !== startYear + 1 ||
            (latest && start <= latest.NgayKetThuc)) fail('RULE_VIOLATION', 'School year dates are out of order')
        const repo = schoolYearRepository(db)
        const yearId = await repo.insertYear({ startYear, start, end })
        for (const term of [{ number: 1, start, end: firstEnd }, { number: 2, start: secondStart, end }]) {
          await repo.offerActiveSubjects(await repo.insertTerm({ yearId, ...term }))
        }
        if (latest && input.copyClasses) await repo.copyClasses(latest.MaNamHoc, yearId)
        await audit({ resource: 'schoolYear', resourceId: yearId, action: 'create', after: { startYear } })
        return { id: yearId, startYear }
      }, { write: true, exclusive: true })
    },

    // Nghỉ học / chuyển trường: giữ hồ sơ, điểm và báo cáo; từ kỳ đang học dở trở đi không tính vào lớp; khóa tài khoản.
    // leave = null là đi học lại (hoặc ghi nhầm): học sinh trở về lớp cũ, tài khoản do Admin tự mở.
    setLeave(actor, studentId, version, leave) {
      return run(actor, adminOnly, async ({ db, academic, admin, audit }) => {
        const student = required(await academic.lockStudent(id(studentId, 'student')), 'Student not found')
        const repo = schoolYearRepository(db)
        let day = null
        let reason = null
        if (leave !== null) {
          day = date(object(leave).date, 'leave date')
          reason = leave.reason
          if (!leaveReasons.includes(reason)) fail('INVALID_INPUT', 'Invalid leave reason')
          if (day > clock()) fail('RULE_VIOLATION', 'Leave date is in the future')
        }
        await repo.setLeave({ studentId, version: id(version, 'version'), day, reason })
        await audit({ resource: 'studentProfile', resourceId: studentId, action: leave ? 'leave' : 'return',
          before: { version: student.PhienBan }, after: { version: student.PhienBan + 1 } })
        if (!leave) {
          for (const row of await academic.enrollmentHistory(studentId)) {
            const group = await academic.lockClassTerm(row.MaLop, row.MaHocKy)
            if (!group.DaChot && group.rosterCount > group.SiSoToiDa) fail('RULE_VIOLATION', 'Class capacity exceeded')
          }
          return academic.findStudent(studentId)
        }
        const account = await repo.studentAccount(studentId)
        if (account && !account.BiKhoa) {
          await admin.setAccountLocked(account.MaTaiKhoan, account.PhienBan, true)
          await audit({ resource: 'account', resourceId: account.MaTaiKhoan, action: 'lock', before: { locked: false }, after: { locked: true } })
        }
        return academic.findStudent(studentId)
      }, { write: true, exclusive: true })
    },

    // Chuyển lớp trong năm học: áp dụng cho các kỳ chưa kết thúc, điểm của các kỳ đó đi theo học sinh.
    transfer(actor, studentId, classId) {
      return run(actor, adminOnly, async context => {
        const { db, academic, audit } = context
        const repo = schoolYearRepository(db)
        id(studentId, 'student')
        const group = required(await academic.findClass(id(classId, 'class')), 'Class not found')
        const moving = []
        for (const term of await openTerms(adminDirectoryRepository(db), group.MaNamHoc, clock())) {
          const current = await academic.findEnrollment(studentId, term.MaHocKy)
          if (current && current.MaLop !== group.MaLop) moving.push({ termId: term.MaHocKy, from: current.MaLop })
        }
        if (!moving.length) fail('INVALID_CONTEXT', 'Student has no open class to leave')
        const levels = new Set()
        for (const { from } of moving) levels.add((await academic.findClass(from)).TenKhoi)
        const sameLevel = levels.size === 1 && levels.has(group.TenKhoi)
        if (!sameLevel) await requireLevel(context, group, [studentId])
        for (const { termId, from } of moving) {
          const locked = new Map()
          for (const item of [from, group.MaLop].sort((a, b) => a - b)) locked.set(item, await academic.lockClassTerm(item, termId))
          const target = locked.get(group.MaLop)
          if (!target?.HoatDong || target.DaChot) fail('INVALID_CONTEXT', 'Expected an open term and active class in the same year')
          if (required(await academic.lockStudent(studentId), 'Student not found').NgayNghi) fail('RULE_VIOLATION', 'Student has left the school')
          if ((await academic.lockEnrollment(studentId, termId))?.MaLop !== from) fail('CONFLICT', 'Enrollment changed')
          if (target.rosterCount + 1 > target.SiSoToiDa) fail('RULE_VIOLATION', 'Class capacity exceeded')
          const grades = await repo.studentGrades(studentId, termId)
          if (grades.length && !sameLevel) fail('RULE_VIOLATION', 'Cannot change grade level after grades exist')
          await repo.removeStudentGrades(studentId, termId)
          await repo.moveEnrollment({ studentId, termId, classId: group.MaLop })
          for (const grade of grades) {
            await academic.advanceGradebook(grade.MaBangDiem, grade.PhienBan)
            const slot = { classId: group.MaLop, termId, subjectId: grade.MaMonHoc }
            const header = await academic.gradebookHeader(slot)
            const gradebookId = header?.MaBangDiem ?? await academic.insertGradebook({ ...slot, yearId: group.MaNamHoc })
            if (header) await academic.advanceGradebook(gradebookId, header.PhienBan)
            await academic.writeGrade({ gradebookId, studentId, termId, classId: group.MaLop,
              shortScore: grade.Diem15Phut, periodScore: grade.Diem1Tiet })
          }
          await audit({ resource: 'enrollment', resourceId: studentId + ':' + termId, action: 'update',
            before: { studentId, classId: from, termId }, after: { studentId, classId: group.MaLop, termId } })
        }
        return { studentId, classId: group.MaLop, termIds: moving.map(row => row.termId) }
      }, { write: true })
    },
  }
}
