import { schoolYearRepository } from '../repositories/schoolYear.js'
import { scoreTypeRepository } from '../repositories/scores.js'
import { adminOnly, canReadClass, classTerm, decimal, email, fail, id, object, requireActiveOffering, required, teacherScope, text } from './foundation.js'
import { publicScoreTypes } from './results.js'
import { today } from './schoolYear.js'

function flag(value, field) {
  if (typeof value !== 'boolean') fail('INVALID_INPUT', 'Invalid ' + field)
  return value
}

function publicPolicy(row, scoreTypes) {
  return { minAge: row.TuoiToiThieu, maxAge: row.TuoiToiDa, capacity: row.SiSoToiDa,
    subjectPass: row.DiemDatMon, semesterPass: row.DiemDatHocKy, minScore: row.DiemToiThieu, maxScore: row.DiemToiDa,
    scoreTypes: publicScoreTypes(scoreTypes), version: row.PhienBan }
}

const maxColumns = 10

// Số cột và hệ số mới của đủ các loại điểm. Số cột 0 là không dùng loại điểm đó.
function readScoreTypes(input, current) {
  if (!Array.isArray(input) || input.length !== current.length) fail('INVALID_INPUT', 'Expected every score type')
  const next = current.map(({ MaLoaiDiem }) => {
    const row = input.find(item => object(item).code === MaLoaiDiem) ?? fail('INVALID_INPUT', 'Expected every score type')
    if (!Number.isInteger(row.columns) || row.columns < 0 || row.columns > maxColumns) fail('INVALID_INPUT', 'Invalid score columns')
    const weight = decimal(row.weight)
    if (Number(weight) === 0) fail('INVALID_INPUT', 'Invalid score weight')
    return { code: MaLoaiDiem, columns: row.columns, weight }
  })
  if (next.every(row => row.columns === 0)) fail('RULE_VIOLATION', 'At least one score column is required')
  return next
}

export function administrationServices(run, clock = today) {
  return {
    teacher(actor, teacherId) {
      return run(actor, ['ADMIN', 'TEACHER'], async ({ admin }) => {
        id(teacherId)
        if (actor.role === 'TEACHER' && teacherId !== actor.profileId) fail('FORBIDDEN', 'Teacher self access only')
        return required(await admin.findTeacher(teacherId), 'Teacher not found')
      })
    },
    saveTeacher(actor, input) {
      return run(actor, adminOnly, async ({ admin, audit }) => {
        object(input)
        const name = text(input.name, 100, 'name')
        const address = email(input.email)
        const teacherId = input.id === undefined ? await admin.insertTeacher({ name, email: address }) : id(input.id)
        const previous = required(await admin.findTeacher(teacherId), 'Teacher not found')
        if (input.id !== undefined) {
          const active = input.active === undefined ? Boolean(previous.HoatDong) : flag(input.active, 'active')
          await admin.updateTeacher({ id: teacherId, version: id(input.version, 'version'), name, email: address, active })
        }
        const saved = await admin.findTeacher(teacherId)
        await audit({ resource: 'teacherProfile', resourceId: teacherId, action: input.id === undefined ? 'create' : 'update',
          before: input.id === undefined ? null : { version: previous.PhienBan, active: Boolean(previous.HoatDong) },
          after: { version: saved.PhienBan, active: Boolean(saved.HoatDong) } })
        return saved
      }, { write: true })
    },
    // Thêm, ngừng hoặc áp dụng lại môn thì các học kỳ chưa kết thúc đổi theo; kỳ đã qua giữ nguyên cách tính.
    saveSubject(actor, input) {
      return run(actor, adminOnly, async ({ admin, audit, db }) => {
        object(input)
        const name = text(input.name, 80, 'subject name')
        const created = input.id === undefined
        const subjectId = created ? await admin.insertSubject(name) : id(input.id)
        const previous = required(await admin.findSubject(subjectId), 'Subject not found')
        if (!created) await admin.updateSubject({ id: subjectId, version: id(input.version, 'version'),
          name, active: input.active === undefined ? Boolean(previous.HoatDong) : flag(input.active, 'active') })
        const saved = await admin.findSubject(subjectId)
        if (created || previous.HoatDong !== saved.HoatDong) {
          const repo = schoolYearRepository(db)
          for (const { MaHocKy } of await repo.unfinishedTerms(clock())) {
            await (saved.HoatDong ? repo.countSubject(MaHocKy, subjectId) : repo.dropSubject(MaHocKy, subjectId))
          }
        }
        await audit({ resource: 'subject', resourceId: subjectId, action: created ? 'create' : 'update',
          before: created ? null : { version: previous.PhienBan, active: Boolean(previous.HoatDong) },
          after: { version: saved.PhienBan, active: Boolean(saved.HoatDong) } })
        return saved
      }, { write: true })
    },
    // Môn đã có điểm, có báo cáo hoặc thuộc kỳ đã chốt thì không xóa, chỉ ngừng áp dụng.
    removeSubject(actor, subjectId, version) {
      return run(actor, adminOnly, async ({ admin, audit, db }) => {
        const subject = required(await admin.findSubject(id(subjectId, 'subject')), 'Subject not found')
        const repo = schoolYearRepository(db)
        const usage = await repo.subjectUsage(subjectId)
        if (usage.grades || usage.reports || usage.closed) fail('RULE_VIOLATION', 'Subject already has grades or reports')
        await repo.deleteSubject(subjectId, id(version, 'version'))
        await audit({ resource: 'subject', resourceId: subjectId, action: 'delete',
          before: { version: subject.PhienBan, active: Boolean(subject.HoatDong) } })
      }, { write: true })
    },
    assign(actor, input) {
      return run(actor, adminOnly, async ({ academic, admin, audit }) => {
        const { type, classId, termId } = object(input)
        if (!['homeroom', 'teaching'].includes(type)) fail('INVALID_INPUT', 'Invalid assignment type')
        const group = await classTerm(academic, classId, termId, { write: true })
        const teacherId = input.teacherId === null ? null : id(input.teacherId, 'teacher')
        const slot = { classId, termId, yearId: group.MaNamHoc,
          ...(type === 'teaching' ? { subjectId: id(input.subjectId, 'subject') } : {}) }
        const previous = type === 'teaching' ? await admin.lockTeaching(slot) : await admin.lockHomeroom(classId)
        if ((previous?.MaGiaoVien ?? null) === teacherId) fail('DUPLICATE', 'Assignment already exists')
        if (teacherId !== null) {
          if (!(await admin.findTeacher(teacherId, true))?.HoatDong) fail('INVALID_CONTEXT', 'Expected an active teacher')
          if (type === 'teaching') await requireActiveOffering(admin, termId, slot.subjectId)
        }
        // Thay hoặc gỡ phân công: cập nhật dòng hiện có theo version, nhật ký giữ giáo viên trước/sau.
        if (previous) {
          const replace = type === 'teaching' ? admin.replaceTeaching : admin.replaceHomeroom
          await replace({ ...slot, teacherId, version: previous.PhienBan, actorId: actor.accountId })
          return { ...slot, teacherId, version: previous.PhienBan + 1 }
        }
        if (type === 'teaching') await admin.insertTeaching({ ...slot, teacherId })
        else await admin.insertHomeroom({ ...slot, teacherId })
        await audit({ resource: type, resourceId: type === 'teaching' ? [classId, termId, slot.subjectId].join(':') : classId,
          action: 'assign', after: { teacherId } })
        return { ...slot, teacherId, version: 1 }
      }, { write: true })
    },
    assignments(actor, termId, classId) {
      return run(actor, ['ADMIN', 'TEACHER'], async context => {
        if (actor.role === 'TEACHER') {
          const scope = await teacherScope(context, termId)
          if (classId == null) return { homerooms: scope.homerooms, slots: scope.slots }
          id(classId, 'class')
          if (!canReadClass(scope, classId)) fail('FORBIDDEN', 'Class outside assignment')
          return { homerooms: scope.homerooms.filter(row => row.MaLop === classId),
            slots: scope.slots.filter(row => row.MaLop === classId) }
        }
        await classTerm(context.academic, classId, termId)
        return { homeroom: await context.admin.classHomeroom(classId), slots: await context.admin.teachingForClass(classId, termId) }
      })
    },
    regulations(actor) {
      return run(actor, adminOnly, async ({ admin, db }) =>
        publicPolicy(required(await admin.currentPolicy(), 'Policy not found'), await scoreTypeRepository(db).current()))
    },
    updateRegulations(actor, input) {
      return run(actor, adminOnly, async ({ admin, policy, audit, db }) => {
        object(input)
        const positive = (value, field) => {
          if (!Number.isInteger(value) || value < 1 || value > 65535) fail('INVALID_INPUT', 'Invalid ' + field)
          return value
        }
        const next = { minAge: positive(input.minAge, 'minAge'), maxAge: positive(input.maxAge, 'maxAge'),
          capacity: positive(input.capacity, 'capacity'), subjectPass: decimal(input.subjectPass), semesterPass: decimal(input.semesterPass),
          minScore: decimal(input.minScore), maxScore: decimal(input.maxScore) }
        const repo = scoreTypeRepository(db)
        const types = await repo.current()
        const scoreTypes = readScoreTypes(input.scoreTypes, types)
        if (next.minAge > next.maxAge) fail('RULE_VIOLATION', 'Minimum age exceeds maximum age')
        if (next.capacity < policy.SiSoToiDa && await schoolYearRepository(db).hasClassLargerThan(next.capacity, clock())) {
          fail('RULE_VIOLATION', 'A class is larger than the new capacity')
        }
        if (Number(next.minScore) >= Number(next.maxScore)) fail('RULE_VIOLATION', 'Minimum score is not below maximum score')
        for (const pass of [next.subjectPass, next.semesterPass]) {
          if (Number(pass) < Number(next.minScore) || Number(pass) > Number(next.maxScore)) fail('RULE_VIOLATION', 'Pass score is outside the score range')
        }
        if ((next.minScore !== policy.DiemToiThieu || next.maxScore !== policy.DiemToiDa) && await repo.hasScoreOutside(next.minScore, next.maxScore)) {
          fail('RULE_VIOLATION', 'Existing scores are outside the new range')
        }
        for (const row of scoreTypes) {
          const previous = types.find(type => type.MaLoaiDiem === row.code)
          if (row.columns < previous.SoCot && await repo.usedBeyond(row.code, row.columns)) fail('RULE_VIOLATION', 'Score column already has grades')
        }
        await admin.updatePolicy(id(input.version, 'version'), next)
        for (const row of scoreTypes) await repo.update(row)
        const { version: _old, ...before } = publicPolicy(policy, types)
        await audit({ resource: 'policy', resourceId: 1, action: 'update',
          before: { ...before, scoreTypes: before.scoreTypes.map(({ code, columns, weight }) => ({ code, columns, weight })) },
          after: { ...next, scoreTypes } })
        return publicPolicy(await admin.currentPolicy(), await repo.current())
      }, { write: true, exclusive: true })
    },
  }
}
