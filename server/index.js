import express from 'express'
import cors from 'cors'
import pool from './config/db.js'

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
  process.once(signal, () => server.close(() => { void pool.end() }))
}
