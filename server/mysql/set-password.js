// Đặt mật khẩu cho tài khoản thử (chỉ dev/test).
//   node --env-file=.env.mysql server/mysql/set-password.js dev <username...> [--unlock]
// Nếu không có TS_NEW_PASSWORD thì tạo mật khẩu ngẫu nhiên và in ra.
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { localPool } from './local.js'

const [stage, ...rest] = process.argv.slice(2)
const flag = rest.includes('--unlock')
const usernames = rest.filter(value => value !== '--unlock')
if (!['dev', 'test'].includes(stage) || !usernames.length || usernames.some(value => value.startsWith('--'))) {
  console.error('Cách dùng: node --env-file=.env.mysql server/mysql/set-password.js <dev|test> <username...> [--unlock]')
  process.exit(1)
}
if (process.env.TS_NEW_PASSWORD && process.env.TS_NEW_PASSWORD.length < 8) {
  console.error('Mật khẩu tối thiểu 8 ký tự')
  process.exit(1)
}

const pool = localPool(stage, 'migration')
try {
  for (const username of usernames) {
    const password = process.env.TS_NEW_PASSWORD || randomBytes(9).toString('base64url')
    const hash = await bcrypt.hash(password, 10)
    const [result] = await pool.execute(
      `UPDATE TAIKHOAN SET PasswordHash=?${flag ? ',BiKhoa=0' : ''},PhienBan=PhienBan+1 WHERE TenDangNhapChuan=?`,
      [hash, username.trim().toLowerCase()],
    )
    if (result.affectedRows !== 1) throw new Error('Không tìm thấy tài khoản ' + username)
    console.log(`Đã cấp mật khẩu cho ${username}${flag ? ' và mở khóa' : ''}.`)
    if (!process.env.TS_NEW_PASSWORD) console.log('Mật khẩu: ' + password)
  }
} catch (error) {
  console.error('Dừng:', error.code ?? error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
