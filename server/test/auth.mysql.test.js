// Cần MySQL test: node --env-file=../.env.mysql --test test/auth.mysql.test.js
import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { createDatabasePool } from '../config/db.js'
import { apiRouter } from '../http/api.js'
import { errorHandler } from '../http/errors.js'
import { localPool } from '../mysql/local.js'
import { credentialRepository } from '../repositories/credentials.js'
import { createAuthServices } from '../services/auth.js'
import { trustedActor } from '../services/foundation.js'
import { createBusinessServices } from '../services/index.js'
import { makeAcademicFixture } from './fixtures/academic.js'

const ready = process.env.TS_MYSQL_TEST_PASSWORD && process.env.TS_MYSQL_AUTH_PASSWORD

test('đăng nhập và các màn học sinh trên MySQL', { skip: !ready }, async () => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  const authPool = createDatabasePool({ DB_PORT: process.env.TS_MYSQL_PORT ?? '33326', DB_USER: 'tssis_test_auth',
    DB_PASSWORD: process.env.TS_MYSQL_AUTH_PASSWORD, DB_NAME: 'tssis_test' })
  const bus = createBusinessServices(app, { clock: () => '2026-12-16' })
  const auth = createAuthServices({ credentials: credentialRepository(authPool), run: bus.run, secret: 'k'.repeat(40) })
  const server = express().use(express.json()).use('/api', apiRouter({ bus, auth })).use(errorHandler).listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}/api`
  const call = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(base + path, { method, body: body && JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } })
    const text = await response.text()
    return { status: response.status, body: text ? JSON.parse(text) : null }
  }

  try {
    const f = await makeAcademicFixture(db)
    const [student, other] = f.students.slice(4, 6)
    const admin = trustedActor({ accountId: f.actor, role: 'ADMIN' })
    await bus.grades.save(admin, { classId: f.lastClass, termId: f.termId, subjectId: f.subjectId, version: 0,
      grades: [{ studentId: student, scores: { '15PHUT': ['9.00'], '1TIET': ['6.00'] } }, { studentId: other, scores: { '15PHUT': ['0.00'] } }] })

    const username = 'e2e-hs-' + f.year
    const testPassword = randomUUID()
    const [[profile]] = await db.query('SELECT Email FROM HOCSINH WHERE MaHocSinh=?', [student])
    const [inserted] = await db.execute(`INSERT INTO TAIKHOAN (TenDangNhap,Email,VaiTro,MaHocSinh,BiKhoa,PasswordHash)
      VALUES (?,?,'STUDENT',?,0,?)`, [username, profile.Email, student, await bcrypt.hash(testPassword, 4)])

    assert.equal((await call('/auth/login', { method: 'POST', body: { username, password: randomUUID() } })).status, 401)
    const login = await call('/auth/login', { method: 'POST', body: { username, password: testPassword } })
    assert.equal(login.status, 200)
    assert.deepEqual(login.body.user, { id: inserted.insertId, role: 'STUDENT', profileId: student })
    const token = login.body.token

    const me = await call('/auth/me', { token })
    assert.equal(me.status, 200)
    assert.equal(me.body.user.username, username)

    const dashboard = await call('/dashboard?termId=' + f.termId, { token })
    assert.equal(dashboard.status, 200)
    assert.equal(dashboard.body.class.name, '10A3')
    assert.equal(dashboard.body.results.subjects[0].average, 7)
    assert.equal(dashboard.body.results.subjects[0].status, 'passed')

    const results = await call(`/students/${student}/results?termId=${f.termId}`, { token })
    assert.equal(results.status, 200)
    assert.equal(results.body.policy.subjectPass, 5)

    assert.equal(dashboard.body.account.username, username)
    assert.equal(dashboard.body.class.size, 39)
    assert.equal((await call('/students/' + student, { token })).body.MaHocSinh, student)

    const myClass = await call(`/classes/${f.lastClass}?termId=${f.termId}`, { token })
    assert.equal(myClass.status, 200)
    assert.equal(myClass.body.size, 39)

    assert.equal((await call(`/students/${other}/results?termId=${f.termId}`, { token })).status, 403)
    assert.equal((await call(`/classes/${f.classId}?termId=${f.termId}`, { token })).status, 403)

    await db.execute('UPDATE TAIKHOAN SET BiKhoa=1 WHERE MaTaiKhoan=?', [inserted.insertId])
    const locked = await call('/auth/me', { token })
    assert.equal(locked.status, 401)
    assert.equal(locked.body.error.code, 'SESSION_EXPIRED')
    const relogin = await call('/auth/login', { method: 'POST', body: { username, password: testPassword } })
    assert.equal(relogin.body.error.code, 'ACCOUNT_LOCKED')
  } finally {
    server.close()
    await Promise.all([db.end(), app.end(), authPool.end()])
  }
})
