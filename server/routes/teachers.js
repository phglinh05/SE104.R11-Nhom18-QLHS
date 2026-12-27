import { Router } from 'express'

// W14–W17: dữ liệu các màn Giáo viên. Lưu điểm dùng route chung PATCH /classes/:id/gradebook trong admin.js.
export function teacherRoutes({ bus, requireSession }) {
  const router = Router()

  router.get('/teacher/workspace', requireSession, async (req, res) => {
    res.json(await bus.teacherPortal.workspace(req.actor))
  })

  return router
}
