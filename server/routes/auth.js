import { Router } from 'express'

export function authRoutes({ auth, requireSession }) {
  const router = Router()

  router.post('/login', async (req, res) => {
    const { username, password, remember } = req.body ?? {}
    res.json(await auth.login({ username, password, remember: remember === true }, { ip: req.ip }))
  })

  router.get('/me', requireSession, async (req, res) => {
    res.json({ user: await auth.me(req.actor) })
  })

  router.post('/logout', requireSession, (req, res) => {
    auth.logout(req.session)
    res.status(204).end()
  })

  return router
}
