import { Router } from 'express'
import { authenticate } from './authenticate.js'
import { notFoundRoute } from './errors.js'
import { authRoutes } from '../routes/auth.js'
import { adminRoutes } from '../routes/admin.js'
import { studentRoutes } from '../routes/students.js'
import { teacherRoutes } from '../routes/teachers.js'

export function apiRouter({ bus, auth }) {
  const router = Router()
  const requireSession = authenticate(auth)
  router.use('/auth', authRoutes({ auth, requireSession }))
  router.use(studentRoutes({ bus, requireSession }))
  router.use(teacherRoutes({ bus, requireSession }))
  router.use(adminRoutes({ bus, requireSession }))
  router.use(notFoundRoute)
  return router
}
