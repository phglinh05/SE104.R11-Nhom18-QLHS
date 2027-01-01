import { Router } from 'express'
import { optionalId, parseId } from '../http/errors.js'

// REST API cho phân hệ Admin (W05–W13). Mọi route cần phiên đăng nhập; BUS tự kiểm tra vai trò và phạm vi.
const body = req => req.body ?? {}
const score = value => (typeof value === 'number' ? String(value) : value)

export function adminRoutes({ bus, requireSession }) {
  const router = Router()
  router.use(requireSession)

  // Ảnh chụp dữ liệu của năm học cho các màn Admin
  router.get('/admin/snapshot', async (req, res) => {
    res.json(await bus.directory.snapshot(req.actor, { yearId: optionalId(req.query.yearId, 'yearId') }))
  })

  // W06 — Quy định
  router.get('/regulations', async (req, res) => {
    res.json(await bus.administration.regulations(req.actor))
  })
  router.put('/regulations', async (req, res) => {
    const input = body(req)
    res.json(await bus.administration.updateRegulations(req.actor, {
      ...input, subjectPass: score(input.subjectPass), semesterPass: score(input.semesterPass),
      minScore: score(input.minScore), maxScore: score(input.maxScore),
      scoreTypes: Array.isArray(input.scoreTypes) ? input.scoreTypes.map(row => ({ code: row?.code, columns: row?.columns, weight: score(row?.weight) })) : input.scoreTypes }))
  })

  // W10 — Môn học
  router.post('/subjects', async (req, res) => {
    const { name } = body(req)
    res.status(201).json(await bus.administration.saveSubject(req.actor, { name }))
  })
  router.patch('/subjects/:id', async (req, res) => {
    const { name, active, version } = body(req)
    res.json(await bus.administration.saveSubject(req.actor, { id: parseId(req.params.id, 'id'), name, active, version }))
  })

  router.delete('/subjects/:id', async (req, res) => {
    await bus.administration.removeSubject(req.actor, parseId(req.params.id, 'id'), parseId(req.query.version, 'version'))
    res.status(204).end()
  })

  // W09 — Giáo viên
  router.get('/teachers/:id', async (req, res) => {
    res.json(await bus.administration.teacher(req.actor, parseId(req.params.id, 'id')))
  })
  router.post('/teachers', async (req, res) => {
    const { name, email } = body(req)
    res.status(201).json(await bus.administration.saveTeacher(req.actor, { name, email }))
  })
  router.patch('/teachers/:id', async (req, res) => {
    const { name, email, active, version } = body(req)
    res.json(await bus.administration.saveTeacher(req.actor, { id: parseId(req.params.id, 'id'), name, email, active, version }))
  })

  // Quyền bổ sung cho giáo viên (ngoài phân công)
  router.post('/teachers/:id/permissions', async (req, res) => {
    const { type, classId, termId, subjectIds } = body(req)
    res.status(201).json(await bus.teacherPermissions.grant(req.actor, { teacherId: parseId(req.params.id, 'id'),
      type, classId, termId, subjectIds }))
  })
  router.delete('/teacher-permissions/:id', async (req, res) => {
    await bus.teacherPermissions.revoke(req.actor, parseId(req.params.id, 'id'))
    res.status(204).end()
  })

  // W08 — Lớp học và xếp lớp
  router.post('/classes', async (req, res) => {
    const { name, levelId, yearId } = body(req)
    res.status(201).json(await bus.directory.saveClass(req.actor, { name, levelId, yearId }))
  })
  router.patch('/classes/:id', async (req, res) => {
    const { name, levelId, active, version } = body(req)
    res.json(await bus.directory.saveClass(req.actor, { id: parseId(req.params.id, 'id'), name, levelId, active, version }))
  })
  router.delete('/classes/:id', async (req, res) => {
    await bus.directory.removeClass(req.actor, parseId(req.params.id, 'id'), parseId(req.query.version, 'version'))
    res.status(204).end()
  })
  router.get('/classes/:id', async (req, res) => {
    res.json(await bus.students.classView(req.actor, parseId(req.params.id, 'id'), parseId(req.query.termId, 'termId')))
  })
  router.post('/classes/:id/roster', async (req, res) => {
    res.json(await bus.directory.enrollYear(req.actor, parseId(req.params.id, 'id'), body(req).studentIds))
  })

  // Năm học, xét lên lớp và chuyển lớp
  router.post('/school-years', async (req, res) => {
    const { start, firstEnd, secondStart, end, copyClasses } = body(req)
    res.status(201).json(await bus.schoolYear.createYear(req.actor, { start, firstEnd, secondStart, end, copyClasses }))
  })
  router.get('/promotion', async (req, res) => {
    res.json(await bus.schoolYear.promotion(req.actor, parseId(req.query.yearId, 'yearId')))
  })
  router.post('/promotion', async (req, res) => {
    res.json(await bus.schoolYear.placeAll(req.actor, body(req).placements))
  })
  router.post('/promotion/graduates', async (req, res) => {
    const { yearId, studentIds } = body(req)
    res.json(await bus.schoolYear.graduate(req.actor, yearId, studentIds))
  })
  router.delete('/students/:id/graduation', async (req, res) => {
    res.json(await bus.schoolYear.undoGraduation(req.actor, parseId(req.params.id, 'id'), parseId(req.query.version, 'version')))
  })
  router.post('/terms/:id/close', async (req, res) => {
    res.json(await bus.schoolYear.closeTerm(req.actor, parseId(req.params.id, 'id')))
  })
  router.post('/terms/:id/reopen', async (req, res) => {
    res.json(await bus.schoolYear.reopenTerm(req.actor, parseId(req.params.id, 'id')))
  })
  router.put('/students/:id/leave', async (req, res) => {
    const { version, leave = null } = body(req)
    res.json(await bus.schoolYear.setLeave(req.actor, parseId(req.params.id, 'id'), version, leave))
  })
  router.post('/students/:id/transfer', async (req, res) => {
    res.json(await bus.schoolYear.transfer(req.actor, parseId(req.params.id, 'id'), body(req).classId))
  })

  // W09, W11 — Phân công chủ nhiệm và giảng dạy
  router.get('/assignments', async (req, res) => {
    res.json(await bus.administration.assignments(req.actor, parseId(req.query.termId, 'termId'),
      optionalId(req.query.classId, 'classId')))
  })
  router.put('/classes/:id/homeroom', async (req, res) => {
    const { teacherId, termId } = body(req)
    res.json(await bus.administration.assign(req.actor, { type: 'homeroom', classId: parseId(req.params.id, 'id'), termId, teacherId }))
  })
  router.put('/classes/:id/teaching-assignment', async (req, res) => {
    const { teacherId, termId, subjectId } = body(req)
    res.json(await bus.administration.assign(req.actor, { type: 'teaching', classId: parseId(req.params.id, 'id'),
      termId, subjectId, teacherId }))
  })

  // W07 — Học sinh
  router.get('/students', async (req, res) => {
    const { q, page, pageSize } = req.query
    const limit = pageSize === undefined ? 25 : parseId(pageSize, 'pageSize')
    res.json(await bus.students.search(req.actor, { prefix: typeof q === 'string' ? q : '',
      termId: optionalId(req.query.termId, 'termId'), classId: optionalId(req.query.classId, 'classId'),
      limit, offset: page === undefined ? 0 : (parseId(page, 'page') - 1) * limit }))
  })
  router.get('/students/:id', async (req, res) => {
    res.json(await bus.students.profile(req.actor, parseId(req.params.id, 'id'), optionalId(req.query.termId, 'termId')))
  })
  router.post('/students', async (req, res) => {
    const { name, gender, birth, address, email, admissionYear } = body(req)
    const admitted = await bus.students.admit(req.actor, { name, gender, birth, address, email, admissionYear })
    res.set('Cache-Control', 'no-store').status(201).json(admitted)
  })
  router.patch('/students/:id', async (req, res) => {
    const { name, gender, birth, address, email, version } = body(req)
    res.json(await bus.students.update(req.actor, parseId(req.params.id, 'id'), version, { name, gender, birth, address, email }))
  })

  // W12 — Bảng điểm
  router.get('/classes/:id/gradebook', async (req, res) => {
    res.json(await bus.grades.gradebook(req.actor, parseId(req.params.id, 'id'),
      parseId(req.query.termId, 'termId'), parseId(req.query.subjectId, 'subjectId')))
  })
  router.patch('/classes/:id/gradebook', async (req, res) => {
    const { termId, subjectId, version, entries } = body(req)
    const grades = Array.isArray(entries) ? entries.map(row => ({ studentId: row?.studentId,
      scores: row?.scores && Object.fromEntries(Object.entries(row.scores)
        .map(([code, list]) => [code, Array.isArray(list) ? list.map(score) : list])) })) : entries
    res.json(await bus.grades.save(req.actor, { classId: parseId(req.params.id, 'id'), termId, subjectId, version, grades }))
  })

  // W13 — Báo cáo tổng kết
  router.post('/reports/preview', async (req, res) => {
    const { type, termId, subjectId, classId, level } = body(req)
    res.json(await bus.reports.preview(req.actor, { type, termId, subjectId, classId, level }))
  })
  router.post('/reports', async (req, res) => {
    const { type, termId, subjectId, classId, level, key } = body(req)
    res.status(201).json(await bus.reports.createSnapshot(req.actor, { type, termId, subjectId, classId, level, key }))
  })
  router.get('/reports', async (req, res) => {
    res.json(await bus.reports.listSnapshots(req.actor, { type: req.query.type, termId: parseId(req.query.termId, 'termId'),
      subjectId: optionalId(req.query.subjectId, 'subjectId'), classId: optionalId(req.query.classId, 'classId') }))
  })
  router.get('/reports/:type/:id', async (req, res) => {
    res.json(await bus.reports.readSnapshot(req.actor, req.params.type, parseId(req.params.id, 'id')))
  })

  // W05 — Tài khoản
  router.post('/accounts', async (req, res) => {
    const { username, role, studentId, teacherId, name, email } = body(req)
    const input = { username, role }
    if (role === 'STUDENT') input.studentId = studentId
    if (role === 'TEACHER') input.teacherId = teacherId
    if (role === 'ADMIN') Object.assign(input, { name, email })
    res.status(201).json(await bus.accounts.createLocked(req.actor, input))
  })
  router.patch('/accounts/:id', async (req, res) => {
    res.json(await bus.directory.updateAccount(req.actor, parseId(req.params.id, 'id'), body(req)))
  })
  router.post('/accounts/:id/password', async (req, res) => {
    const { version, unlock } = body(req)
    const issued = await bus.accounts.issuePassword(req.actor, parseId(req.params.id, 'id'), { version, unlock })
    res.set('Cache-Control', 'no-store').json(issued)
  })
  router.put('/accounts/:id/status', async (req, res) => {
    const { locked, version } = body(req)
    const accountId = parseId(req.params.id, 'id')
    if (locked === true) res.json(await bus.accounts.deactivate(req.actor, accountId, version))
    else if (locked === false) res.json(await bus.directory.activateAccount(req.actor, accountId, version))
    else res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Invalid locked' } })
  })

  return router
}
