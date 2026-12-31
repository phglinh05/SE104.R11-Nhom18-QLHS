import { adminDirectoryRepository } from '../repositories/adminDirectory.js'
import { reportRepository } from '../repositories/reports.js'
import { schoolYearRepository } from '../repositories/schoolYear.js'
import { scoreTypeRepository } from '../repositories/scores.js'
import { teacherPermissionRepository } from '../repositories/teacherPermissions.js'
import { publicPermission } from './teacherPermissions.js'
import { adminOnly, email, fail, id, object, required, text } from './foundation.js'
import { publicScoreTypes } from './results.js'
import { judgeStudents, placeStudents, repeatsOf, today } from './schoolYear.js'

// BUS cho các màn Admin: ảnh chụp dữ liệu của một năm học, lưu lớp, xếp lớp cả năm và sửa/mở khóa tài khoản.

function flag(value, field) {
  if (typeof value !== 'boolean') fail('INVALID_INPUT', 'Invalid ' + field)
  return value
}

// Tên lớp phải bắt đầu bằng đúng tên khối, ví dụ khối 10 có 10A1.
function requireLevelName(name, level) {
  if (!name.startsWith(level) || /^\d/u.test(name.slice(level.length))) fail('RULE_VIOLATION', 'Class name does not match grade level')
}

function previousYear(verdict) {
  return verdict ? { className: verdict.className, outcome: verdict.outcome, nextLevel: verdict.nextLevel } : null
}

export function pickYear(years, day) {
  return years.find(row => row.NgayBatDau <= day && day <= row.NgayKetThuc) ?? years.at(-1) ?? null
}

export function pickTerm(terms, day) {
  return terms.find(row => row.NgayBatDau <= day && day <= row.NgayKetThuc) ??
    terms.find(row => !row.DaChot && row.NgayBatDau > day) ?? terms.at(-1) ?? null
}

async function currentYear(directory, clock, yearId) {
  const years = await directory.years()
  const year = yearId == null ? pickYear(years, clock()) : years.find(row => row.MaNamHoc === id(yearId, 'year'))
  return required(year, 'School year not found')
}

async function reportsOf(db, terms) {
  const repo = reportRepository(db)
  const reports = []
  for (const term of terms) {
    for (const type of ['subject', 'semester']) {
      for (const item of await repo.listSnapshots(type, { termId: term.MaHocKy, limit: 100 })) {
        const snapshot = await repo.readSnapshot(type, item.id)
        if (!snapshot) continue
        const { header, rows } = snapshot
        reports.push({ type, id: header.id, termId: header.MaHocKy, termNumber: term.SoKy,
          subjectId: header.MaMonHoc ?? null, subjectName: header.TenMonSnapshot ?? null,
          createdAt: header.ThoiDiemLap, levelLabel: header.NhanKhoiLoc, subjectPass: header.DiemDatMon,
          semesterPass: header.DiemDatHocKy,
          rows: rows.map(row => ({ classId: row.MaLop, className: row.TenLopSnapshot, level: row.NhanKhoiSnapshot,
            size: row.SiSo, passed: row.SoLuongDat, missing: row.SoLuongThieu, passRate: row.TiLe })) })
      }
    }
  }
  return reports.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

export function adminDirectoryServices(run, clock = today) {
  return {
    snapshot(actor, { yearId } = {}) {
      return run(actor, adminOnly, async context => {
        const { db, admin } = context
        const directory = adminDirectoryRepository(db)
        const year = await currentYear(directory, clock, yearId)
        const terms = await directory.terms(year.MaNamHoc)
        const current = pickTerm(terms, clock())
        const policy = required(await admin.currentPolicy(), 'Policy not found')
        const enrollments = await directory.enrollments(year.MaNamHoc)
        const offerings = await directory.offerings(year.MaNamHoc)
        const verdicts = await judgeStudents(context, year.NamBatDau)
        const repeats = await repeatsOf(db, year.NamBatDau)
        const byStudent = new Map()
        const lastClass = new Map()
        for (const row of enrollments) {
          const map = byStudent.get(row.MaHocSinh) ?? {}
          if (row.ConHoc) map[row.MaHocKy] = row.MaLop
          byStudent.set(row.MaHocSinh, map)
          lastClass.set(row.MaHocSinh, row.MaLop)
        }
        return {
          years: (await directory.years()).map(row => ({ id: row.MaNamHoc, startYear: row.NamBatDau })),
          year: { id: year.MaNamHoc, startYear: year.NamBatDau, start: year.NgayBatDau, end: year.NgayKetThuc },
          terms: terms.map(row => ({ id: row.MaHocKy, number: row.SoKy, scoreTypes: publicScoreTypes(row.LoaiDiem), start: row.NgayBatDau, end: row.NgayKetThuc,
            closed: Boolean(row.DaChot), subjectPass: row.NguongMonKhiChot, semesterPass: row.NguongKyKhiChot })),
          currentTermId: current?.MaHocKy ?? null,
          levels: (await directory.levels()).map(row => ({ id: row.MaKhoi, name: row.TenKhoi })),
          policy: { minAge: policy.TuoiToiThieu, maxAge: policy.TuoiToiDa, capacity: policy.SiSoToiDa,
            subjectPass: policy.DiemDatMon, semesterPass: policy.DiemDatHocKy,
            minScore: policy.DiemToiThieu, maxScore: policy.DiemToiDa,
            scoreTypes: publicScoreTypes(await scoreTypeRepository(db).current()), version: policy.PhienBan },
          classes: (await directory.classes(year.MaNamHoc)).map(row => ({ id: row.MaLop, name: row.TenLop,
            levelId: row.MaKhoi, level: row.TenKhoi, active: Boolean(row.HoatDong), version: row.PhienBan,
            homeroomTeacherId: row.MaGVCN ?? null, homeroomVersion: row.PhienBanCN ?? null })),
          students: (await directory.students()).map(row => ({ id: row.MaHocSinh, name: row.HoTen, gender: row.GioiTinh,
            birth: row.NgaySinh, address: row.DiaChi, email: row.Email, version: row.PhienBan,
            enrollments: byStudent.get(row.MaHocSinh) ?? {}, previous: previousYear(verdicts.get(row.MaHocSinh)),
            left: row.NgayNghi ? { date: row.NgayNghi, reason: row.LyDoNghi, note: row.GhiChuNghi,
              classId: lastClass.get(row.MaHocSinh) ?? null } : null,
            graduated: row.NgayTotNghiep, repeats: repeats.get(row.MaHocSinh) ?? 0 })),
          teachers: (await directory.teachers()).map(row => ({ id: row.MaGiaoVien, name: row.HoTen, email: row.Email,
            active: Boolean(row.HoatDong), version: row.PhienBan })),
          subjects: (await directory.subjects()).map(row => ({ id: row.MaMonHoc, name: row.TenMonHoc,
            active: Boolean(row.HoatDong), version: row.PhienBan,
            offeredTerms: offerings.filter(item => item.MaMonHoc === row.MaMonHoc && item.TinhVaoTongKet).map(item => item.MaHocKy) })),
          teaching: (await directory.teaching(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, teacherId: row.MaGiaoVien, version: row.PhienBan })),
          permissions: (await teacherPermissionRepository(db).ofYear(year.MaNamHoc)).map(publicPermission),
          gradebooks: (await directory.gradebooks(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, version: row.PhienBan })),
          grades: (await directory.grades(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, studentId: row.MaHocSinh, scores: row.Diem })),
          accounts: (await directory.accounts()).map(row => ({ id: row.MaTaiKhoan, username: row.TenDangNhap,
            email: row.Email, role: row.VaiTro, adminName: row.HoTenAdmin, studentId: row.MaHocSinh,
            teacherId: row.MaGiaoVien, locked: Boolean(row.BiKhoa), version: row.PhienBan })),
          reports: await reportsOf(db, terms),
        }
      })
    },

    saveClass(actor, input) {
      return run(actor, adminOnly, async ({ db, audit }) => {
        object(input)
        const directory = adminDirectoryRepository(db)
        const name = text(input.name, 30, 'class name')
        const level = required(await directory.findLevel(id(input.levelId, 'level')), 'Grade level not found')
        requireLevelName(name, level.TenKhoi)
        if (input.id === undefined) {
          const year = await currentYear(directory, clock, input.yearId)
          const classId = await directory.insertClass({ name, levelId: level.MaKhoi, yearId: year.MaNamHoc })
          await audit({ resource: 'class', resourceId: classId, action: 'create', after: { version: 1, active: true } })
          return directory.findClass(classId)
        }
        const previous = required(await directory.findClass(id(input.id, 'class'), true), 'Class not found')
        if (previous.MaKhoi !== level.MaKhoi && (await schoolYearRepository(db).classUsage(previous.MaLop)).students) {
          fail('RULE_VIOLATION', 'Class with students cannot change grade level')
        }
        const active = input.active === undefined ? Boolean(previous.HoatDong) : flag(input.active, 'active')
        await directory.updateClass({ id: previous.MaLop, version: id(input.version, 'version'), name, levelId: level.MaKhoi, active })
        await audit({ resource: 'class', resourceId: previous.MaLop, action: 'update',
          before: { version: previous.PhienBan, active: Boolean(previous.HoatDong) }, after: { version: previous.PhienBan + 1, active } })
        return directory.findClass(previous.MaLop)
      }, { write: true })
    },

    // Chỉ xóa lớp chưa có học sinh và chưa nằm trong báo cáo đã lưu; phân công của lớp được xóa theo.
    removeClass(actor, classId, version) {
      return run(actor, adminOnly, async ({ db, audit }) => {
        const group = required(await adminDirectoryRepository(db).findClass(id(classId, 'class'), true), 'Class not found')
        const repo = schoolYearRepository(db)
        const usage = await repo.classUsage(group.MaLop)
        if (usage.students) fail('RULE_VIOLATION', 'Class still has students')
        if (usage.reports) fail('RULE_VIOLATION', 'Class is used in saved reports')
        await repo.deleteClass(group.MaLop, id(version, 'version'))
        await audit({ resource: 'class', resourceId: group.MaLop, action: 'delete', before: { version: group.PhienBan, active: Boolean(group.HoatDong) } })
      }, { write: true })
    },

    enrollYear(actor, classId, studentIds) {
      return run(actor, adminOnly, context => placeStudents(context, classId, studentIds, clock()), { write: true })
    },

    updateAccount(actor, accountId, input) {
      return run(actor, adminOnly, async ({ db, admin, audit }) => {
        object(input)
        if (Object.keys(input).some(key => !['username', 'name', 'email', 'version'].includes(key))) {
          fail('INVALID_INPUT', 'Account role and profile are fixed after creation')
        }
        const target = required(await admin.findAccountById(id(accountId), true), 'Account not found')
        const username = text(input.username, 64, 'username')
        const managedEmail = target.Email?.endsWith('@tssis.edu.vn')
        if (/\s/u.test(username) || (managedEmail && !/^[a-z0-9][a-z0-9._-]*$/i.test(username))) {
          fail('INVALID_INPUT', 'Invalid username')
        }
        let address = target.Email
        let adminName = target.HoTenAdmin
        if (target.VaiTro === 'ADMIN') {
          adminName = text(input.name, 100, 'admin name')
          if (!managedEmail) address = email(input.email)
        }
        if (managedEmail) {
          address = input.email === undefined ? target.Email : email(input.email).toLowerCase()
          if (!/^[a-z0-9][a-z0-9._-]*@tssis\.edu\.vn$/i.test(address)) fail('INVALID_INPUT', 'Invalid account email')
        }
        await adminDirectoryRepository(db).updateAccount({ id: target.MaTaiKhoan, version: id(input.version, 'version'),
          username, adminName, email: address })
        await audit({ resource: 'account', resourceId: target.MaTaiKhoan, action: 'update' })
        return admin.findAccountById(target.MaTaiKhoan)
      }, { write: true, exclusive: true })
    },

    activateAccount(actor, accountId, version) {
      return run(actor, adminOnly, async ({ admin, academic, audit }) => {
        const target = required(await admin.findAccountById(id(accountId), true), 'Account not found')
        if (target.MaHocSinh && (await academic.findStudent(target.MaHocSinh)).NgayNghi) fail('RULE_VIOLATION', 'Student has left the school')
        if (target.PhienBan !== id(version, 'version')) fail('CONFLICT', 'Account version changed')
        if (!target.BiKhoa) return target
        await admin.setAccountLocked(target.MaTaiKhoan, version, false)
        await audit({ resource: 'account', resourceId: target.MaTaiKhoan, action: 'unlock', before: { locked: true }, after: { locked: false } })
        return admin.findAccountById(target.MaTaiKhoan)
      }, { write: true, exclusive: true })
    },
  }
}
