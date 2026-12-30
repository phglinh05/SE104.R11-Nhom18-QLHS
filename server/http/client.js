import express from 'express'
import { join } from 'node:path'

// Phục vụ giao diện đã build (client/dist) cùng cổng với API. Đường dẫn của React Router trả về index.html.
export function clientRouter(dist) {
  const router = express.Router()
  router.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y' }), (req, res) => res.sendStatus(404))
  router.use(express.static(dist, { index: false }))
  router.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method)) return next()
    res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: dist })
  })
  return router
}
