import { adminDirectoryRepository } from '../repositories/adminDirectory.js'
import { reportRepository } from '../repositories/reports.js'
import { adminOnly, email, fail, id, object, required, text } from './foundation.js'

// BUS cho các màn Admin: ảnh chụp dữ liệu của một năm học, lưu lớp, xếp lớp cả năm và sửa/mở khóa tài khoản.
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(new Date())

function flag(value, field) {
  if (typeof value !== 'boolean') fail('INVALID_INPUT', 'Invalid ' + field)
  return value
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
      return run(actor, adminOnly, async ({ db, admin }) => {
        const directory = adminDirectoryRepository(db)
        const year = await currentYear(directory, clock, yearId)
        const terms = await directory.terms(year.MaNamHoc)
        const current = pickTerm(terms, clock())
        const policy = required(await admin.currentPolicy(), 'Policy not found')
        const enrollments = await directory.enrollments(year.MaNamHoc)
        const offerings = await directory.offerings(year.MaNamHoc)
        const byStudent = new Map()
        for (const row of enrollments) {
          const map = byStudent.get(row.MaHocSinh) ?? {}
          map[row.MaHocKy] = row.MaLop
          byStudent.set(row.MaHocSinh, map)
        }
        return {
          year: { id: year.MaNamHoc, startYear: year.NamBatDau, start: year.NgayBatDau, end: year.NgayKetThuc },
          terms: terms.map(row => ({ id: row.MaHocKy, number: row.SoKy, start: row.NgayBatDau, end: row.NgayKetThuc,
            closed: Boolean(row.DaChot) })),
          currentTermId: current?.MaHocKy ?? null,
          levels: (await directory.levels()).map(row => ({ id: row.MaKhoi, name: row.TenKhoi })),
          policy: { minAge: policy.TuoiToiThieu, maxAge: policy.TuoiToiDa, capacity: policy.SiSoToiDa,
            subjectPass: policy.DiemDatMon, semesterPass: policy.DiemDatHocKy, version: policy.PhienBan },
          classes: (await directory.classes(year.MaNamHoc)).map(row => ({ id: row.MaLop, name: row.TenLop,
            levelId: row.MaKhoi, level: row.TenKhoi, active: Boolean(row.HoatDong), version: row.PhienBan,
            homeroomTeacherId: row.MaGVCN ?? null, homeroomVersion: row.PhienBanCN ?? null })),
          students: (await directory.students()).map(row => ({ id: row.MaHocSinh, name: row.HoTen, gender: row.GioiTinh,
            birth: row.NgaySinh, address: row.DiaChi, email: row.Email, version: row.PhienBan,
            enrollments: byStudent.get(row.MaHocSinh) ?? {} })),
          teachers: (await directory.teachers()).map(row => ({ id: row.MaGiaoVien, name: row.HoTen, email: row.Email,
            active: Boolean(row.HoatDong), version: row.PhienBan })),
          subjects: (await directory.subjects()).map(row => ({ id: row.MaMonHoc, name: row.TenMonHoc,
            active: Boolean(row.HoatDong), version: row.PhienBan,
            offeredTerms: offerings.filter(item => item.MaMonHoc === row.MaMonHoc && item.TinhVaoTongKet).map(item => item.MaHocKy) })),
          teaching: (await directory.teaching(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, teacherId: row.MaGiaoVien, version: row.PhienBan })),
          gradebooks: (await directory.gradebooks(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, version: row.PhienBan })),
          grades: (await directory.grades(year.MaNamHoc)).map(row => ({ classId: row.MaLop, termId: row.MaHocKy,
            subjectId: row.MaMonHoc, studentId: row.MaHocSinh, shortScore: row.Diem15Phut, periodScore: row.Diem1Tiet })),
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
        if (input.id === undefined) {
          const year = await currentYear(directory, clock, input.yearId)
          const classId = await directory.insertClass({ name, levelId: level.MaKhoi, yearId: year.MaNamHoc })
          await audit({ resource: 'class', resourceId: classId, action: 'create', after: { version: 1, active: true } })
          return directory.findClass(classId)
        }
        const previous = required(await directory.findClass(id(input.id, 'class'), true), 'Class not found')
        const active = input.active === undefined ? Boolean(previous.HoatDong) : flag(input.active, 'active')
        await directory.updateClass({ id: previous.MaLop, version: id(input.version, 'version'), name, levelId: level.MaKhoi, active })
        await audit({ resource: 'class', resourceId: previous.MaLop, action: 'update',
          before: { version: previous.PhienBan, active: Boolean(previous.HoatDong) }, after: { version: previous.PhienBan + 1, active } })
        return directory.findClass(previous.MaLop)
      }, { write: true })
    },

    // Xếp học sinh vào lớp cho mọi học kỳ chưa chốt và chưa kết thúc của năm học chứa lớp.
    enrollYear(actor, classId, studentIds) {
      return run(actor, adminOnly, async ({ db, academic, audit }) => {
        if (!Array.isArray(studentIds) || !studentIds.length) fail('INVALID_INPUT', 'Expected a nonempty roster batch')
        const selected = studentIds.map(value => id(value, 'student')).sort((a, b) => a - b)
        if (new Set(selected).size !== selected.length) fail('DUPLICATE', 'Duplicate student in enrollment batch')
        const directory = adminDirectoryRepository(db)
        const group = required(await academic.findClass(id(classId, 'class')), 'Class not found')
        const day = clock()
        const open = (await directory.terms(group.MaNamHoc)).filter(term => !term.DaChot)
        const terms = open.some(term => term.NgayKetThuc >= day) ? open.filter(term => term.NgayKetThuc >= day) : open
        if (!terms.length) fail('INVALID_CONTEXT', 'No open term in the class year')
        const added = []
        for (const term of terms) {
          const context = await academic.lockClassTerm(group.MaLop, term.MaHocKy, { countRoster: true })
          if (!context || !context.HoatDong) fail('INVALID_CONTEXT', 'Expected an open term and active class in the same year')
          const pending = []
          for (const studentId of selected) {
            required(await academic.lockStudent(studentId), 'Student not found')
            const existing = await academic.lockEnrollment(studentId, term.MaHocKy)
            if (existing && existing.MaLop !== group.MaLop) fail('DUPLICATE', 'Student already enrolled in another class this term')
            if (!existing) pending.push(studentId)
          }
          if (pending.length + context.rosterCount > context.SiSoToiDa) fail('RULE_VIOLATION', 'Class capacity exceeded')
          for (const studentId of pending) {
            await academic.addEnrollment({ studentId, classId: group.MaLop, termId: term.MaHocKy, yearId: group.MaNamHoc })
            await audit({ resource: 'enrollment', resourceId: studentId + ':' + term.MaHocKy, action: 'assign',
              after: { studentId, classId: group.MaLop, termId: term.MaHocKy } })
            added.push({ studentId, termId: term.MaHocKy })
          }
        }
        return { classId: group.MaLop, added }
      }, { write: true })
    },

    updateAccount(actor, accountId, input) {
      return run(actor, adminOnly, async ({ db, admin, academic, audit }) => {
        object(input)
        const target = required(await admin.findAccountById(id(accountId), true), 'Account not found')
        const username = text(input.username, 64, 'username')
        if (/\s/u.test(username)) fail('INVALID_INPUT', 'Invalid username')
        let address = target.Email
        let adminName = target.HoTenAdmin
        if (target.VaiTro === 'ADMIN') {
          adminName = text(input.name, 100, 'admin name')
          address = email(input.email)
        } else if (target.VaiTro === 'TEACHER') address = required(await admin.findTeacher(target.MaGiaoVien), 'Teacher not found').Email
        else address = required(await academic.findStudent(target.MaHocSinh), 'Student not found').Email
        await adminDirectoryRepository(db).updateAccount({ id: target.MaTaiKhoan, version: id(input.version, 'version'),
          username, adminName, email: address })
        await audit({ resource: 'account', resourceId: target.MaTaiKhoan, action: 'update' })
        return admin.findAccountById(target.MaTaiKhoan)
      }, { write: true, exclusive: true })
    },

    activateAccount(actor, accountId, version) {
      return run(actor, adminOnly, async ({ admin, audit }) => {
        const target = required(await admin.findAccountById(id(accountId), true), 'Account not found')
        if (target.PhienBan !== id(version, 'version')) fail('CONFLICT', 'Account version changed')
        if (!target.BiKhoa) return target
        await admin.setAccountLocked(target.MaTaiKhoan, version, false)
        await audit({ resource: 'account', resourceId: target.MaTaiKhoan, action: 'unlock', before: { locked: true }, after: { locked: false } })
        return admin.findAccountById(target.MaTaiKhoan)
      }, { write: true, exclusive: true })
    },
  }
}
