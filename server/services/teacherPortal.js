import { adminDirectoryRepository } from '../repositories/adminDirectory.js'
import { reportRepository } from '../repositories/reports.js'
import { teacherPortalRepository } from '../repositories/teacherPortal.js'
import { pickTerm, pickYear } from './adminDirectory.js'
import { required, teacherScope } from './foundation.js'
import { termPolicy } from './results.js'
import { publicPermission } from './teacherPermissions.js'

// Dữ liệu các màn Giáo viên (Tổng quan, Lớp phụ trách, Học sinh, Bảng điểm). Chỉ đọc.
// Mã giáo viên lấy từ phiên đăng nhập, không nhận từ client. Lưu điểm dùng grades.save.
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' }).format(new Date())

// Báo cáo đã lưu: học kỳ chỉ của lớp chủ nhiệm, môn thêm lớp đang dạy môn đó.
async function reportsFor(db, term, homeroomIds, slots) {
  const repo = reportRepository(db)
  const taught = subjectId => [...new Set([...homeroomIds, ...slots.filter(slot => slot.MaMonHoc === subjectId).map(slot => slot.MaLop)])]
  const everyClass = [...new Set([...homeroomIds, ...slots.map(slot => slot.MaLop)])]
  const reports = []
  for (const type of ['subject', 'semester']) {
    const listed = await repo.listSnapshots(type, { termId: term.MaHocKy, limit: 100, classIds: type === 'subject' ? everyClass : homeroomIds })
    for (const item of listed) {
      const classIds = type === 'subject' ? taught((await repo.context(type, item.id)).MaMonHoc) : homeroomIds
      const snapshot = classIds.length ? await repo.readSnapshot(type, item.id, classIds) : null
      if (!snapshot?.rows.length) continue
      const { header, rows } = snapshot
      reports.push({ type, id: header.id, subjectId: header.MaMonHoc ?? null, subjectName: header.TenMonSnapshot ?? null,
        createdAt: header.ThoiDiemLap, levelLabel: header.NhanKhoiLoc, subjectPass: header.DiemDatMon, semesterPass: header.DiemDatHocKy,
        rows: rows.map(row => ({ classId: row.MaLop, className: row.TenLopSnapshot, size: row.SiSo, passed: row.SoLuongDat,
          missing: row.SoLuongThieu, passRate: row.TiLe })) })
    }
  }
  return reports.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

async function termView(context, term, current) {
  const base = { id: term.MaHocKy, number: term.SoKy, finalRequired: Boolean(term.TinhDiemCuoiKy), multiScores: Boolean(term.TinhDiemCuoiKy && term.NhieuCotDiem), closed: Boolean(term.DaChot), policy: termPolicy(term, current) }
  const scope = await teacherScope(context, term.MaHocKy)
  const homeroomIds = scope.homerooms.map(row => row.MaLop)
  const classIds = [...new Set([...homeroomIds, ...scope.slots.map(slot => slot.MaLop)])]
  const readable = row => homeroomIds.includes(row.MaLop) ||
    scope.slots.some(slot => slot.MaLop === row.MaLop && slot.MaMonHoc === row.MaMonHoc)
  const repo = teacherPortalRepository(context.db)
  return {
    ...base,
    classes: (await repo.classes(classIds)).map(row => ({ id: row.MaLop, name: row.TenLop, level: row.TenKhoi,
      active: Boolean(row.HoatDong), homeroomTeacherId: row.MaGVCN, homeroomTeacher: row.TenGVCN })),
    students: (await repo.roster(term.MaHocKy, classIds)).map(row => ({ id: row.MaHocSinh, name: row.HoTen, classId: row.MaLop })),
    subjects: (await context.academic.termSubjects(term.MaHocKy)).map(row => ({ id: row.MaMonHoc, name: row.TenMonHoc,
      active: Boolean(row.HoatDong), counted: Boolean(row.TinhVaoTongKet) })),
    teaching: (await repo.teaching(term.MaHocKy, classIds)).map(row => ({ classId: row.MaLop, subjectId: row.MaMonHoc,
      teacherId: row.MaGiaoVien, teacher: row.HoTen })),
    gradebooks: (await repo.gradebooks(term.MaHocKy, classIds)).filter(readable)
      .map(row => ({ classId: row.MaLop, subjectId: row.MaMonHoc, version: row.PhienBan })),
    grades: (await repo.grades(term.MaHocKy, classIds)).filter(readable).map(row => ({ classId: row.MaLop, subjectId: row.MaMonHoc,
      studentId: row.MaHocSinh, shortScore: row.Diem15Phut, periodScore: row.Diem1Tiet, finalScore: row.DiemCuoiKy, shortScores: row.CacDiem15Phut, periodScores: row.CacDiem1Tiet })),
    permissions: scope.grants.map(publicPermission).map(({ id, classId, subjectId, type }) => ({ id, classId, subjectId, type })),
    reports: await reportsFor(context.db, term, homeroomIds, scope.slots),
  }
}

export function teacherPortalServices(run, clock = today) {
  return {
    workspace(actor) {
      return run(actor, ['TEACHER'], async context => {
        const { admin, db } = context
        const teacher = required(await admin.findTeacher(actor.profileId), 'Teacher not found')
        const account = await admin.findAccountById(actor.accountId)
        const policy = required(await admin.currentPolicy(), 'Policy not found')
        const directory = adminDirectoryRepository(db)
        const year = required(pickYear(await directory.years(), clock()), 'School year not found')
        const terms = await directory.terms(year.MaNamHoc)
        const views = []
        for (const term of terms) views.push(await termView(context, term, policy))
        return {
          teacher: { id: teacher.MaGiaoVien, name: teacher.HoTen, email: teacher.Email },
          account: { username: account.TenDangNhap, email: account.Email },
          year: { id: year.MaNamHoc, startYear: year.NamBatDau },
          currentTermId: pickTerm(terms, clock())?.MaHocKy ?? null,
          policy: { subjectPass: policy.DiemDatMon, semesterPass: policy.DiemDatHocKy },
          terms: views,
        }
      })
    },
  }
}
