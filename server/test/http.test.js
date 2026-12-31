import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { apiRouter } from '../http/api.js'
import { errorHandler } from '../http/errors.js'
import { createAuthServices } from '../services/auth.js'
import { BusinessError, fail } from '../services/foundation.js'
import { studentPortalServices } from '../services/studentPortal.js'

// Mật khẩu thử sinh ngẫu nhiên mỗi lần chạy test
const goodPassword = randomUUID()
const wrongPassword = randomUUID()
const hash = bcrypt.hashSync(goodPassword, 4)
const accounts = [
  { MaTaiKhoan: 1, TenDangNhap: 'quantri', VaiTro: 'ADMIN', MaHocSinh: null, MaGiaoVien: null, BiKhoa: 0, PasswordHash: hash },
  { MaTaiKhoan: 2, TenDangNhap: 'review.hs001', VaiTro: 'STUDENT', MaHocSinh: 7, MaGiaoVien: null, BiKhoa: 0, PasswordHash: hash },
  { MaTaiKhoan: 3, TenDangNhap: 'bikhoa', VaiTro: 'STUDENT', MaHocSinh: 8, MaGiaoVien: null, BiKhoa: 1, PasswordHash: hash },
  { MaTaiKhoan: 5, TenDangNhap: 'review.gv01', VaiTro: 'TEACHER', MaHocSinh: null, MaGiaoVien: 2, BiKhoa: 0, PasswordHash: hash },
  { MaTaiKhoan: 4, TenDangNhap: 'chuacap', VaiTro: 'STUDENT', MaHocSinh: 9, MaGiaoVien: null, BiKhoa: 0, PasswordHash: null },
]
const credentials = {
  findByUsername: async name => accounts.find(row => row.TenDangNhap === name.trim().toLowerCase()) ?? null,
  findById: async accountId => accounts.find(row => row.MaTaiKhoan === accountId) ?? null,
}

const scoreTypes = [{ MaLoaiDiem: '15PHUT', TenLoaiDiem: 'Điểm 15 phút', SoCot: 1, HeSo: '1.00' },
  { MaLoaiDiem: '1TIET', TenLoaiDiem: 'Điểm 1 tiết', SoCot: 1, HeSo: '2.00' }]
const academic = {
  findStudent: async studentId => (studentId === 7 ? { MaHocSinh: 7, HoTen: 'Nguyễn Gia An', GioiTinh: 'Nữ',
    NgaySinh: '2010-03-12', DiaChi: 'TP. HCM', Email: 'hs7@example.test' } : null),
  enrollmentHistory: async () => [{ MaHocKy: 11, SoKy: 1, MaNamHoc: 3, NamBatDau: 2026, MaLop: 5, TenLop: '10A1' }],
  findTerm: async termId => (termId === 11 ? { MaHocKy: 11, SoKy: 1, NamBatDau: 2026, DaChot: 0, LoaiDiem: scoreTypes } : null),
  findClass: async () => ({ MaLop: 5, TenLop: '10A1', TenKhoi: '10', MaNamHoc: 3 }),
  roster: async () => [{ MaHocSinh: 7, HoTen: 'Nguyễn Gia An' }, { MaHocSinh: 10, HoTen: 'Trần Minh Anh' }],
  results: async () => [
    { MaMonHoc: 1, TenMonHoc: 'Toán', Diem: { '15PHUT': ['9.00'], '1TIET': ['6.00'] } },
    { MaMonHoc: 2, TenMonHoc: 'Ngữ văn', Diem: { '15PHUT': ['0.00'], '1TIET': ['0.00'] } },
    { MaMonHoc: 3, TenMonHoc: 'Tin học', Diem: { '1TIET': ['8.00'] } },
  ],
}
const admin = {
  currentPolicy: async () => ({ DiemDatMon: '5.00', DiemDatHocKy: '5.00' }),
  classHomeroom: async () => ({ HoTen: 'Nguyễn Minh An' }),
  teachingForClass: async () => [{ MaMonHoc: 1, TenMonHoc: 'Toán', HoTen: 'Trần Hồng Hà' }],
  findAccountById: async accountId => {
    const row = accounts.find(item => item.MaTaiKhoan === accountId)
    return row && { ...row, Email: row.TenDangNhap + '@example.test', HoTenAdmin: row.VaiTro === 'ADMIN' ? 'Quản trị' : null }
  },
  findTeacher: async () => null,
}
// db giả chỉ phục vụ truy vấn danh sách học kỳ của năm học; chưa có kết quả cả năm
const db = { execute: async sql => [sql.includes('FROM XEPLOP') ? [] : [{ MaHocKy: 11, MaNamHoc: 3, SoKy: 1, NgayBatDau: '2026-09-05', NgayKetThuc: '2027-01-15', DaChot: 0 }]] }
const run = async (actor, allowed, work) => {
  if (!allowed.includes(actor.role)) fail('FORBIDDEN', 'Operation outside role scope')
  return work({ academic, admin, actor, db })
}

async function startServer() {
  const auth = createAuthServices({ credentials, run, secret: 'x'.repeat(40) })
  const bus = {
    studentPortal: studentPortalServices(run),
    students: {
      profile: async (actor, studentId) => {
        if (actor.role === 'STUDENT' && studentId !== actor.profileId) throw new BusinessError('FORBIDDEN', 'Student self access only')
        return academic.findStudent(studentId)
      },
      classView: async (actor, classId, termId) => {
        if (actor.role === 'STUDENT' && classId !== 5) throw new BusinessError('FORBIDDEN', 'Class outside enrollment')
        return { group: { MaLop: classId, TenLop: '10A1', TenKhoi: '10', MaNamHoc: 3, MaHocKy: termId }, size: 2,
          homeroom: { HoTen: 'Nguyễn Minh An' }, teachers: [{ MaMonHoc: 1, TenMonHoc: 'Toán', HoTen: 'Trần Hồng Hà' }] }
      },
    },
  }
  const app = express()
  app.use(express.json())
  app.use('/api', apiRouter({ bus, auth }))
  app.use(errorHandler)
  const server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}/api`
  async function call(path, { method = 'GET', body, token } = {}) {
    const response = await fetch(base + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    })
    const text = await response.text()
    return { status: response.status, body: text ? JSON.parse(text) : null }
  }
  async function login(username) {
    const result = await call('/auth/login', { method: 'POST', body: { username, password: goodPassword } })
    assert.equal(result.status, 200)
    return result.body.token
  }
  return { server, call, login }
}

test('đăng nhập: thiếu trường, sai mật khẩu, không tồn tại, chưa cấp mật khẩu, bị khóa', async () => {
  const { server, call } = await startServer()
  try {
    const empty = await call('/auth/login', { method: 'POST', body: { username: '', password: '' } })
    assert.equal(empty.status, 400)
    assert.equal(empty.body.error.code, 'INVALID_INPUT')
    assert.ok(empty.body.error.fields.username && empty.body.error.fields.password)

    for (const [username, password] of [['quantri', wrongPassword], ['khongco', goodPassword], ['chuacap', goodPassword]]) {
      const result = await call('/auth/login', { method: 'POST', body: { username, password } })
      assert.equal(result.status, 401)
      assert.equal(result.body.error.code, 'INVALID_CREDENTIALS')
    }
    const locked = await call('/auth/login', { method: 'POST', body: { username: 'bikhoa', password: goodPassword } })
    assert.equal(locked.status, 403)
    assert.equal(locked.body.error.code, 'ACCOUNT_LOCKED')

    const badJson = await call('/auth/login', { method: 'POST', body: '{hong' })
    assert.equal(badJson.status, 400)
  } finally {
    server.close()
  }
})

test('đăng nhập đúng 3 vai trò, /me, đăng xuất thu hồi phiên, không trả hash', async () => {
  const { server, call, login } = await startServer()
  try {
    const ok = await call('/auth/login', { method: 'POST', body: { username: ' Review.HS001 ', password: goodPassword } })
    assert.equal(ok.status, 200)
    assert.deepEqual(ok.body.user, { id: 2, role: 'STUDENT', profileId: 7 })
    assert.ok(!JSON.stringify(ok.body).includes('$2'))

    const me = await call('/auth/me', { token: ok.body.token })
    assert.equal(me.status, 200)
    assert.equal(me.body.user.name, 'Nguyễn Gia An')
    assert.equal(me.body.user.role, 'STUDENT')

    const adminToken = await login('quantri')
    assert.equal((await call('/auth/me', { token: adminToken })).body.user.role, 'ADMIN')
    const teacherToken = await login('review.gv01')
    assert.deepEqual((await call('/auth/me', { token: teacherToken })).body.user.profileId, 2)
    assert.equal((await call('/dashboard', { token: teacherToken })).status, 403)
    for (const token of [adminToken, teacherToken, ok.body.token]) {
      assert.equal((await call('/auth/me', { token, method: 'PATCH',
        body: { name: 'Changed name', username: 'changed', email: 'changed@example.test' } })).status, 404)
    }

    assert.equal((await call('/auth/logout', { method: 'POST', token: ok.body.token })).status, 204)
    const after = await call('/auth/me', { token: ok.body.token })
    assert.equal(after.status, 401)
    assert.equal(after.body.error.code, 'SESSION_EXPIRED')

    assert.equal((await call('/auth/me')).status, 401)
    assert.equal((await call('/auth/me', { token: 'gia.mao.token' })).body.error.code, 'SESSION_EXPIRED')
  } finally {
    server.close()
  }
})

test('khóa tài khoản khi đang đăng nhập làm phiên hết hiệu lực ngay', async () => {
  const { server, call, login } = await startServer()
  const account = accounts.find(row => row.MaTaiKhoan === 1)
  try {
    const token = await login('quantri')
    account.BiKhoa = 1
    const result = await call('/auth/me', { token })
    assert.equal(result.status, 401)
    assert.equal(result.body.error.code, 'SESSION_EXPIRED')
  } finally {
    account.BiKhoa = 0
    server.close()
  }
})

test('sai quá 5 lần thì trả 429', async () => {
  const { server, call } = await startServer()
  try {
    for (let i = 0; i < 5; i++) {
      assert.equal((await call('/auth/login', { method: 'POST', body: { username: 'quantri', password: wrongPassword } })).status, 401)
    }
    const blocked = await call('/auth/login', { method: 'POST', body: { username: 'quantri', password: goodPassword } })
    assert.equal(blocked.status, 429)
    assert.equal(blocked.body.error.code, 'TOO_MANY_ATTEMPTS')
  } finally {
    server.close()
  }
})

test('kết quả học tập: TB theo công thức chung, điểm 0 khác điểm trống, trạng thái theo THAMSO', async () => {
  const { server, call, login } = await startServer()
  try {
    const token = await login('review.hs001')
    const result = await call('/students/7/results?termId=11', { token })
    assert.equal(result.status, 200)
    const [math, literature, informatics] = result.body.subjects
    assert.equal(math.average, 7)
    assert.equal(math.status, 'passed')
    assert.equal(literature.scores['15PHUT'][0], 0)
    assert.equal(literature.average, 0)
    assert.equal(literature.status, 'failed')
    assert.equal(informatics.scores['15PHUT'], undefined)
    assert.equal(informatics.average, null)
    assert.equal(informatics.status, 'missing')
    assert.deepEqual(result.body.counts, { passed: 1, failed: 1, missing: 1 })
    assert.deepEqual(result.body.semester, { average: null, status: 'missing' })
    assert.deepEqual(result.body.policy, { subjectPass: 5, semesterPass: 5 })
  } finally {
    server.close()
  }
})

test('học sinh chỉ xem dữ liệu của mình; thiếu phiên 401; ID sai 400', async () => {
  const { server, call, login } = await startServer()
  try {
    const token = await login('review.hs001')
    const profile = await call('/students/7', { token })
    assert.equal(profile.status, 200)
    assert.equal(profile.body.HoTen, 'Nguyễn Gia An')

    for (const path of ['/students/8', '/students/8/results?termId=11', '/students/8/terms', '/classes/6?termId=11']) {
      const denied = await call(path, { token })
      assert.equal(denied.status, 403, path)
      assert.equal(denied.body.error.code, 'FORBIDDEN')
    }
    assert.equal((await call('/students/7')).status, 401)
    assert.equal((await call('/students/abc', { token })).status, 400)
    assert.equal((await call('/students/7/results', { token })).status, 400)

    const dashboard = await call('/dashboard', { token })
    assert.equal(dashboard.status, 200)
    assert.equal(dashboard.body.student.birth, '2010-03-12')
    assert.deepEqual(dashboard.body.account, { username: 'review.hs001', email: 'review.hs001@example.test' })
    assert.deepEqual(dashboard.body.class, { id: 5, name: '10A1', level: '10', size: 2, homeroom: 'Nguyễn Minh An',
      teachers: [{ subjectId: 1, subject: 'Toán', teacher: 'Trần Hồng Hà' }] })
    assert.deepEqual(dashboard.body.progress, { total: 3, complete: 2, entered: 3 })
    assert.deepEqual(dashboard.body.termProgress, [{ termId: 11, number: 1, total: 3, complete: 2, entered: 3 }])
    assert.deepEqual(dashboard.body.currentClass, { id: 5, name: '10A1', level: '10', homeroom: 'Nguyễn Minh An' })
    assert.equal(dashboard.body.yearResult, null)
    assert.equal((await call('/dashboard?termId=x', { token })).status, 400)

    const myClass = await call('/classes/5?termId=11', { token })
    assert.equal(myClass.status, 200)
    assert.equal(myClass.body.size, 2)

    const adminToken = await login('quantri')
    assert.equal((await call('/dashboard', { token: adminToken })).status, 403)
    assert.equal((await call('/students/7', { token: adminToken })).status, 200)
    assert.equal((await call('/khong-co', { token })).status, 404)
  } finally {
    server.close()
  }
})
