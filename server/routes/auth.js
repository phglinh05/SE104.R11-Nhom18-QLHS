import { Router } from 'express'

export function authRoutes({ auth, requireSession }) {
  const router = Router()

  router.get('/password-support', (req, res) => {
    const email = process.env.PASSWORD_SUPPORT_EMAIL?.trim() || 'quantrivientusac@tssis.edu.vn'
    const valid = email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)
    res.json({ email: valid ? email : null })
  })

  router.post('/login', async (req, res) => {
    const { username, password, remember } = req.body ?? {}
    res.json(await auth.login({ username, password, remember: remember === true }, { ip: req.ip }))
  })

  router.get('/me', requireSession, async (req, res) => {
    res.json({ user: await auth.me(req.actor) })
  })
  router.patch('/me', requireSession, async (req, res) => {
    res.json(await auth.updateMe(req.actor, req.body))
  })
  router.post('/me/password', requireSession, async (req, res) => {
    await auth.changePassword(req.actor, req.body)
    res.status(204).end()
  })

  router.post('/logout', requireSession, (req, res) => {
    auth.logout(req.session)
    res.status(204).end()
  })

  return router
}
