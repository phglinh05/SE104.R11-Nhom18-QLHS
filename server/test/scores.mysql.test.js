import assert from 'node:assert/strict'
import test from 'node:test'
import { localPool } from '../mysql/local.js'
import { createBusinessServices } from '../services/index.js'
import { trustedActor } from '../services/foundation.js'
import { makeAcademicFixture } from './fixtures/academic.js'

test('Quy định điểm số: số cột, hệ số và thang điểm trên MySQL', { skip: !process.env.TS_MYSQL_TEST_PASSWORD }, async t => {
  const db = localPool('test', 'migration')
  const app = localPool('test', 'app')
  let original
  const f = await makeAcademicFixture(db)
  const actor = trustedActor({ accountId: f.actor, role: 'ADMIN' })
  const bus = createBusinessServices(app, { clock: () => f.year + '-10-01' })
  const rule = { code: 'RULE_VIOLATION' }
  const [student] = f.students
  const slot = { classId: f.classId, termId: f.termId, subjectId: f.subjectId }
  const policy = () => bus.administration.regulations(actor)
  const update = async change => bus.administration.updateRegulations(actor, { ...await policy(), ...change })
  const types = async change => (await policy()).scoreTypes.map(row => ({ ...row, ...change[row.code] }))
  const board = () => bus.grades.gradebook(actor, f.classId, f.termId, f.subjectId)
  const save = async scores => bus.grades.save(actor, { ...slot, version: (await board()).version, grades: [{ studentId: student, scores }] })
  const result = async termId => (await bus.studentPortal.results(actor, student, termId ?? f.termId)).subjects[0]
  try {
    original = await policy()
    // Học kỳ I theo quy định hiện hành, học kỳ II giữ công thức cũ của dữ liệu mẫu
    await db.execute('DELETE FROM LOAIDIEMHOCKY WHERE MaHocKy=?', [f.termId])
    await bus.students.enroll(actor, f.classId, f.termId, [student])

    await t.test('nhiều cột, hệ số riêng; thiếu một cột thì chưa có trung bình; điểm 0 vẫn tính', async () => {
      await update({ scoreTypes: await types({ '15PHUT': { columns: 3, weight: '1.00' }, '1TIET': { columns: 1, weight: '2.00' }, CUOIKY: { columns: 1, weight: '3.00' } }) })
      await save({ '15PHUT': ['8', '7', null], '1TIET': ['6'], CUOIKY: ['5'] })
      assert.deepEqual([(await result()).average, (await result()).status], [null, 'missing'])
      await save({ '15PHUT': ['8', '7', '0'] }) // loại điểm không gửi thì giữ nguyên
      assert.equal((await result()).average, 5.25) // (8 + 7 + 0 + 2×6 + 3×5) / 8
      assert.deepEqual((await result()).scores, { '15PHUT': [8, 7, 0], '1TIET': [6], CUOIKY: [5] })
      const { version } = await board()
      await save({ '15PHUT': ['8.00', '7', '0'] })
      assert.equal((await board()).version, version) // không đổi gì thì không tăng phiên bản
      await assert.rejects(save({ '15PHUT': ['8', '7', '0', '9'] }), { code: 'INVALID_CONTEXT' })
      await assert.rejects(save({ MIENG: ['8'] }), { code: 'INVALID_CONTEXT' })
      await assert.rejects(save({ '15PHUT': '8' }), { code: 'INVALID_INPUT' })
      await assert.rejects(save(undefined), { code: 'INVALID_INPUT' })
    })

    await t.test('đổi hệ số thì tính lại ngay ở điểm học sinh và báo cáo; nhật ký ghi lại', async () => {
      await update({ scoreTypes: await types({ '1TIET': { weight: '1.50' }, CUOIKY: { weight: '2.00' } }) })
      assert.equal((await result()).average, 5.23) // (15 + 9 + 10) / 6,5
      const report = await bus.reports.preview(actor, { type: 'subject', termId: f.termId, subjectId: f.subjectId, classId: f.classId })
      assert.equal(report.rows[0].passed, 1)
      const [[log]] = await db.query("SELECT Truoc,Sau FROM NHATKYNGHIEPVU WHERE LoaiTaiNguyen='policy' ORDER BY MaSuKien DESC LIMIT 1")
      assert.equal(log.Truoc.scoreTypes[1].weight, '2.00')
      assert.equal(log.Sau.scoreTypes[1].weight, '1.50')
    })

    await t.test('không giảm cột đã có điểm, không nhận quy định sai', async () => {
      await assert.rejects(update({ scoreTypes: await types({ '15PHUT': { columns: 2 } }) }), rule)
      await assert.rejects(update({ scoreTypes: await types({ CUOIKY: { columns: 0 } }) }), rule)
      await assert.rejects(update({ scoreTypes: await types({ '15PHUT': { columns: 0 }, '1TIET': { columns: 0 }, CUOIKY: { columns: 0 } }) }), rule)
      for (const change of [{ columns: 11 }, { columns: 1.5 }, { columns: -1 }, { weight: '0' }, { weight: '11' }]) {
        await assert.rejects(update({ scoreTypes: await types({ '15PHUT': change }) }), { code: 'INVALID_INPUT' })
      }
      await assert.rejects(update({ scoreTypes: (await types({})).slice(1) }), { code: 'INVALID_INPUT' })
      await assert.rejects(update({ version: 1, scoreTypes: await types({}) }), { code: 'CONFLICT' })
    })

    await t.test('điểm tối thiểu và tối đa', async () => {
      await assert.rejects(update({ minScore: '1.00' }), rule) // đang có điểm 0
      await assert.rejects(update({ minScore: '5.00', maxScore: '5.00' }), rule)
      await assert.rejects(update({ maxScore: '4.00' }), rule) // điểm đạt 5 nằm ngoài thang
      await assert.rejects(update({ maxScore: '11.00' }), { code: 'INVALID_INPUT' })
      await update({ maxScore: '9.00' })
      await assert.rejects(save({ '1TIET': ['9.5'] }), rule)
      await save({ '1TIET': ['9'] })
      await save({ '1TIET': ['6'] })
      await update({ maxScore: '10.00' })
    })

    await t.test('chốt học kỳ giữ số cột và hệ số; đổi quy định sau đó không làm đổi kết quả cũ', async () => {
      const before = (await result()).average
      await bus.schoolYear.closeTerm(actor, f.termId)
      await update({ scoreTypes: await types({ '15PHUT': { columns: 1, weight: '1.00' }, '1TIET': { weight: '5.00' } }) })
      assert.equal((await result()).average, before)
      const terms = (await bus.directory.snapshot(actor, { yearId: f.yearId })).terms
      assert.deepEqual(terms.map(term => term.scoreTypes.map(row => [row.columns, row.weight])),
        [[[3, '1.00'], [1, '1.50'], [1, '2.00']], [[1, '1.00'], [1, '2.00'], [0, '3.00']]])
      await bus.schoolYear.reopenTerm(actor, f.termId) // mở lại vẫn theo số cột đã giữ nên điểm cũ còn đủ
      assert.equal((await result()).average, before)
      await save({ '15PHUT': ['8', '7', '1'] })
      await bus.schoolYear.closeTerm(actor, f.termId)
    })
  } finally {
    if (original) await update({ ...original, version: (await policy()).version })
    await app.end()
    await db.end()
  }
})
