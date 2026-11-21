import express from 'express'
import cors from 'cors'
import pool from './config/db.js'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 3000
app.listen(PORT, async () => {
  console.log(`Server chạy tại http://localhost:${PORT}`)
  try {
    await pool.query('SELECT 1')
    console.log('Đã kết nối MySQL')
  } catch (loi) {
    console.error('Chưa kết nối được MySQL:', loi.message)
  }
})
