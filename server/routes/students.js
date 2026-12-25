import { Router } from 'express'
import { optionalId, parseId } from '../http/errors.js'

// Hồ sơ /students/:id và lớp /classes/:id dùng route chung trong admin.js (BUS tự giới hạn học sinh chỉ xem của mình).

export function studentRoutes({ bus, requireSession }) {
  const router = Router()
  const portal = bus.studentPortal

  router.get('/dashboard', requireSession, async (req, res) => {
    res.json(await portal.dashboard(req.actor, optionalId(req.query.termId, 'term')))
  })

  router.get('/students/:id/terms', requireSession, async (req, res) => {
    res.json({ items: await portal.terms(req.actor, parseId(req.params.id, 'student')) })
  })

  router.get('/students/:id/results', requireSession, async (req, res) => {
    res.json(await portal.results(req.actor, parseId(req.params.id, 'student'), parseId(req.query.termId, 'term')))
  })

  return router
}
