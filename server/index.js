import express from 'express'
import cors from 'cors'
import { resolve } from 'node:path'
import pool, { createDatabasePool } from './config/db.js'
import { apiRouter } from './http/api.js'
import { clientRouter } from './http/client.js'
import { errorHandler } from './http/errors.js'
import { credentialRepository } from './repositories/credentials.js'
import { createAuthServices } from './services/auth.js'
import { createBusinessServices } from './services/index.js'

const authPool = createDatabasePool({ ...process.env, DB_USER: process.env.DB_AUTH_USER, DB_PASSWORD: process.env.DB_AUTH_PASSWORD, DB_POOL_SIZE: '3' })
const bus = createBusinessServices(pool)
const auth = createAuthServices({ credentials: credentialRepository(authPool), run: bus.run, secret: process.env.JWT_SECRET })

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.get('/api/ready', async (req, res) => {
  try {
    const [rows] = await pool.query({ sql: 'SELECT Id FROM THAMSO WHERE Id=1', timeout: 2000 })
    res.status(rows.length === 1 ? 200 : 503).json({ ok: rows.length === 1 })
  } catch {
    res.status(503).json({ ok: false })
  }
})

app.use('/api', apiRouter({ bus, auth }))
// Bản triển khai một cổng: đặt CLIENT_DIST tới thư mục build của client. Khi dev thì Vite tự phục vụ giao diện.
if (process.env.CLIENT_DIST) app.use(clientRouter(resolve(process.env.CLIENT_DIST)))
app.use(errorHandler)

const PORT = process.env.PORT || 3000
const server = app.listen(PORT, process.env.HTTP_HOST, async () => {
  console.log(`Server chạy tại http://localhost:${PORT}`)
  try {
    await pool.query('SELECT 1')
    console.log('Đã kết nối MySQL')
  } catch (loi) {
    console.error('Chưa kết nối được MySQL:', loi.code ?? 'DB_UNAVAILABLE')
  }
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => { void pool.end(); void authPool.end() }))
}
