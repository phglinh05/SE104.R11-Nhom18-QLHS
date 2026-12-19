import { Router } from 'express'
import { optionalId, parseId } from '../http/errors.js'

export function studentRoutes({ bus, requireSession }) {
  const router = Router()
  const portal = bus.studentPortal

  router.get('/dashboard', requireSession, async (req, res) => {
    res.json(await portal.dashboard(req.actor, optionalId(req.query.termId, 'term')))
  })

  router.get('/students/:id', requireSession, async (req, res) => {
    res.json(await portal.profile(req.actor, parseId(req.params.id, 'student')))
  })

  router.get('/students/:id/terms', requireSession, async (req, res) => {
    res.json({ items: await portal.terms(req.actor, parseId(req.params.id, 'student')) })
  })

  router.get('/students/:id/results', requireSession, async (req, res) => {
    res.json(await portal.results(req.actor, parseId(req.params.id, 'student'), parseId(req.query.termId, 'term')))
  })

  router.get('/classes/:id', requireSession, async (req, res) => {
    const view = await bus.students.classView(req.actor, parseId(req.params.id, 'class'), parseId(req.query.termId, 'term'))
    const { group } = view
    res.json({
      id: group.MaLop, name: group.TenLop, level: group.TenKhoi, yearId: group.MaNamHoc, termId: group.MaHocKy,
      ...(view.students
        ? { students: view.students.map(row => ({ id: row.MaHocSinh, name: row.HoTen })) }
        : {
            size: view.size,
            homeroom: view.homeroom?.HoTen ?? null,
            teachers: view.teachers.map(row => ({ subjectId: row.MaMonHoc, subject: row.TenMonHoc, teacher: row.HoTen })),
          }),
    })
  })

  return router
}
