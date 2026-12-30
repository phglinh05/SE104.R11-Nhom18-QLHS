import { teacherPermissionRepository } from '../repositories/teacherPermissions.js'
import { adminOnly, classTerm, fail, id, object, requireActiveOffering, required } from './foundation.js'

// Quyền bổ sung cho giáo viên theo lớp và học kỳ:
//   viewGrades - xem điểm một môn; editGrades - xem và nhập/sửa điểm một môn;
//   viewClass - xem điểm mọi môn, tổng kết và báo cáo của lớp như chủ nhiệm (chỉ xem).
export const permissionTypes = { viewClass: 'XEM_LOP', viewGrades: 'XEM_DIEM', editGrades: 'NHAP_DIEM' }
const codes = Object.keys(permissionTypes)
const nameOf = stored => codes.find(code => permissionTypes[code] === stored)
const level = stored => codes.indexOf(nameOf(stored)) + 1

export const publicPermission = row => ({ id: row.MaQuyen, teacherId: row.MaGiaoVien, classId: row.MaLop, termId: row.MaHocKy,
  subjectId: row.MaMonHoc, type: nameOf(row.LoaiQuyen) })

const resourceId = slot => [slot.teacherId, slot.classId, slot.termId, slot.subjectId ?? 0].join(':')

export function teacherPermissionServices(run) {
  return {
    // Cấp cho một hoặc nhiều môn cùng lúc. Đã có quyền trên môn đó thì đổi sang loại quyền mới.
    grant(actor, input) {
      return run(actor, adminOnly, async ({ db, academic, admin, audit }) => {
        const { type, classId, termId } = object(input)
        const teacherId = id(input.teacherId, 'teacher')
        if (!Object.hasOwn(permissionTypes, type)) fail('INVALID_INPUT', 'Invalid permission type')
        let subjects = [null]
        if (type === 'viewClass') {
          if (input.subjectIds != null) fail('INVALID_INPUT', 'Class permission does not take subjects')
        } else {
          if (!Array.isArray(input.subjectIds) || !input.subjectIds.length) fail('INVALID_INPUT', 'Expected at least one subject')
          subjects = [...new Set(input.subjectIds.map(value => id(value, 'subject')))].sort((a, b) => a - b)
        }
        const group = await classTerm(academic, classId, termId, { write: true })
        const teacher = required(await admin.findTeacher(teacherId, true), 'Teacher not found')
        if (!teacher.HoatDong) fail('RULE_VIOLATION', 'Teacher is inactive')
        const repo = teacherPermissionRepository(db)
        const stored = permissionTypes[type]
        for (const subjectId of subjects) {
          if (subjectId !== null) await requireActiveOffering(admin, termId, subjectId)
          const slot = { teacherId, classId, termId, subjectId }
          const previous = await repo.lockSlot(slot)
          if (previous?.LoaiQuyen === stored) continue
          if (previous) await repo.change(previous.MaQuyen, stored)
          else await repo.insert({ ...slot, yearId: group.MaNamHoc, type: stored })
          await audit({ resource: 'permission', resourceId: resourceId(slot), action: previous ? 'update' : 'assign',
            before: previous ? { level: level(previous.LoaiQuyen) } : null, after: { level: level(stored) } })
        }
        return (await repo.ofYear(group.MaNamHoc)).filter(row => row.MaGiaoVien === teacherId).map(publicPermission)
      }, { write: true })
    },
    revoke(actor, permissionId) {
      return run(actor, adminOnly, async ({ db, academic, audit }) => {
        const repo = teacherPermissionRepository(db)
        const row = required(await repo.find(id(permissionId, 'permission')), 'Permission not found')
        // Khóa lớp trước để không thu hồi giữa lúc giáo viên đang lưu điểm.
        await academic.lockClassTerm(row.MaLop, row.MaHocKy, { countRoster: false })
        const permission = publicPermission(row)
        await repo.remove(row.MaQuyen)
        await audit({ resource: 'permission', resourceId: resourceId(permission), action: 'unassign', before: { level: level(row.LoaiQuyen) } })
      }, { write: true })
    },
  }
}
