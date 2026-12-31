import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { createHash, randomUUID } from 'node:crypto'
import { allRoles, BusinessError, fail, id, object, required, text, trustedActor } from './foundation.js'

// Xác thực bằng JWT. Mỗi request đọc lại tài khoản nên khóa tài khoản là phiên hết hiệu lực ngay.
// Đăng xuất chỉ thu hồi token trong bộ nhớ, restart server thì token cũ vẫn dùng được tới khi hết hạn.

const SESSION_TTL = '8h'
const REMEMBER_TTL = '7d'
const MAX_FAILURES = 5
const FAILURE_WINDOW_MS = 15 * 60 * 1000
const DUMMY_HASH = bcrypt.hashSync('tssis-dummy-password', 10)

// Dấu vết mật khẩu trong token: đặt lại mật khẩu thì các phiên cũ hết hiệu lực.
const passwordMark = row => createHash('sha256').update(row.PasswordHash ?? '').digest('base64url').slice(0, 16)

function profileOf(row) {
  return row.VaiTro === 'TEACHER' ? row.MaGiaoVien : row.VaiTro === 'STUDENT' ? row.MaHocSinh : null
}

export function createAuthServices({ credentials, run, secret, now = Date.now }) {
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET phải có ít nhất 32 ký tự')
  const revoked = new Map()
  const failures = new Map()

  function pruneRevoked() {
    const seconds = Math.floor(now() / 1000)
    for (const [jti, exp] of revoked) if (exp <= seconds) revoked.delete(jti)
  }

  function throttleKey(ip, username) {
    return `${ip ?? ''}|${username.trim().toLowerCase()}`
  }

  return {
    async login({ username, password, remember } = {}, { ip } = {}) {
      const fields = {}
      if (typeof username !== 'string' || !username.trim() || username.length > 64) fields.username = 'Nhập tên đăng nhập.'
      if (typeof password !== 'string' || !password || password.length > 128) fields.password = 'Nhập mật khẩu.'
      if (Object.keys(fields).length) {
        throw Object.assign(new BusinessError('INVALID_INPUT', 'Thông tin đăng nhập chưa hợp lệ.'), { fields })
      }

      const key = throttleKey(ip, username)
      const entry = failures.get(key)
      if (entry && entry.until > now() && entry.count >= MAX_FAILURES) {
        fail('TOO_MANY_ATTEMPTS', 'Đăng nhập sai quá nhiều lần. Thử lại sau 15 phút.')
      }

      const row = await credentials.findByUsername(username)
      const matches = await bcrypt.compare(password, row?.PasswordHash ?? DUMMY_HASH)
      if (!row || !row.PasswordHash || !matches) {
        const active = entry && entry.until > now() ? entry : { count: 0, until: now() + FAILURE_WINDOW_MS }
        failures.set(key, { ...active, count: active.count + 1 })
        fail('INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.')
      }
      // kiểm tra khóa sau khi đúng mật khẩu để không lộ trạng thái tài khoản
      if (row.BiKhoa) fail('ACCOUNT_LOCKED', 'Tài khoản đã bị khóa.')
      failures.delete(key)

      const profileId = profileOf(row)
      const token = jwt.sign({ role: row.VaiTro, pid: profileId, pwd: passwordMark(row) }, secret, {
        subject: String(row.MaTaiKhoan), jwtid: randomUUID(), expiresIn: remember ? REMEMBER_TTL : SESSION_TTL,
      })
      return { token, user: { id: row.MaTaiKhoan, role: row.VaiTro, profileId } }
    },

    async verify(token) {
      let payload
      try {
        payload = jwt.verify(token, secret)
      } catch {
        fail('SESSION_EXPIRED', 'Phiên đăng nhập đã hết hạn.')
      }
      if (revoked.has(payload.jti)) fail('SESSION_EXPIRED', 'Phiên đăng nhập đã hết hạn.')
      const accountId = Number(payload.sub)
      const row = Number.isInteger(accountId) ? await credentials.findById(accountId) : null
      if (!row || row.BiKhoa || row.VaiTro !== payload.role || profileOf(row) !== payload.pid || passwordMark(row) !== payload.pwd) {
        fail('SESSION_EXPIRED', 'Phiên đăng nhập đã hết hạn.')
      }
      return {
        actor: trustedActor({ accountId, role: row.VaiTro, profileId: profileOf(row) }),
        session: { jti: payload.jti, exp: payload.exp },
      }
    },

    logout(session) {
      pruneRevoked()
      revoked.set(session.jti, session.exp)
    },

    updateMe(actor, input) {
      return run(actor, allRoles, async ({ admin, audit }) => {
        const { name: rawName } = object(input)
        const name = text(rawName, 100, 'name')
        await admin.updateOwnName(actor, name)
        await audit({ resource: 'account', resourceId: actor.accountId, action: 'update' })
        return { name }
      }, { write: true })
    },

    changePassword(actor, input) {
      const { currentPassword, newPassword } = object(input)
      if (typeof currentPassword !== 'string' || Buffer.byteLength(currentPassword) > 72 ||
          typeof newPassword !== 'string' || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72 ||
          currentPassword === newPassword) fail('INVALID_INPUT', 'Invalid password')
      return run(actor, allRoles, async ({ admin, audit }) => {
        const account = required(await admin.findAccountById(actor.accountId, true), 'Account not found')
        const row = await credentials.findById(actor.accountId)
        if (!row?.PasswordHash || !await bcrypt.compare(currentPassword, row.PasswordHash)) {
          fail('RULE_VIOLATION', 'Current password is incorrect')
        }
        await admin.setPassword(actor.accountId, account.PhienBan, await bcrypt.hash(newPassword, 10), Boolean(account.BiKhoa))
        await audit({ resource: 'account', resourceId: actor.accountId, action: 'update' })
      }, { write: true, exclusive: true })
    },

    me(actor) {
      return run(actor, allRoles, async ({ academic, admin }) => {
        const account = required(await admin.findAccountById(id(actor.accountId, 'account')), 'Account not found')
        const name = actor.role === 'ADMIN' ? account.HoTenAdmin
          : actor.role === 'STUDENT' ? (await academic.findStudent(actor.profileId))?.HoTen
            : (await admin.findTeacher(actor.profileId))?.HoTen
        return { id: account.MaTaiKhoan, username: account.TenDangNhap, email: account.Email,
          role: account.VaiTro, profileId: actor.profileId, name: name ?? null }
      })
    },
  }
}
