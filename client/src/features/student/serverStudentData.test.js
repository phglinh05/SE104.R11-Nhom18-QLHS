import assert from 'node:assert/strict'
import test from 'node:test'
import { toStudentView } from './serverStudentData.js'

const dto = {
  student: { id: 7, name: 'Nguyễn Gia An', gender: 'Nữ', birth: '2011-03-12', address: 'TP. Hồ Chí Minh', email: 'hs7@example.test' },
  account: { username: 'hs001', email: 'hs7@example.test' },
  terms: [{ termId: 12, number: 2, yearStart: 2026, classId: 5, className: '10A1' },
    { termId: 11, number: 1, yearStart: 2026, classId: 5, className: '10A1' }],
  termId: 11,
  class: { id: 5, name: '10A1', level: '10', size: 2, homeroom: null,
    teachers: [{ subjectId: 1, subject: 'Toán', teacher: 'Trần Hồng Hà' }] },
  results: {
    subjects: [
      { id: 1, name: 'Toán', shortScore: 9, periodScore: 6, average: 7, status: 'passed' },
      { id: 2, name: 'Ngữ văn', shortScore: 0, periodScore: 0, average: 0, status: 'failed' },
      { id: 3, name: 'Tin học', shortScore: null, periodScore: 8, average: null, status: 'missing' },
    ],
    counts: { passed: 1, failed: 1, missing: 1 },
    semester: { average: null, status: 'missing' },
  },
  termProgress: [{ termId: 11, number: 1, total: 3, complete: 2, entered: 3 },
    { termId: 12, number: 2, total: 3, complete: 0, entered: 0 }],
}

test('dữ liệu máy chủ đổi sang đúng dạng màn Học sinh', () => {
  const view = toStudentView(dto, null)
  assert.equal(view.term, '1')
  assert.equal(view.student.id, 'HS007')
  assert.deepEqual(view.group, { id: 'LOP005', name: '10A1', level: '10', size: 2, homeroom: undefined })
  assert.deepEqual(view.results.map(row => row.status), ['pass', 'fail', 'missing'])
  assert.equal(view.results[1].shortScore, 0)
  assert.equal(view.results[2].shortScore, null)
  assert.deepEqual(view.counts, { pass: 1, fail: 1, missing: 1 })
  assert.deepEqual(view.teaching, [{ id: 'MH001', subject: 'Toán', teacher: 'Trần Hồng Hà' }])
  assert.deepEqual(view.termProgress, [{ term: '1', total: 3, entered: true, complete: 2 },
    { term: '2', total: 3, entered: false, complete: 0 }])
  assert.deepEqual(view.semester, { average: null, pass: false })
})

test('học sinh chưa xếp lớp, chưa có điểm', () => {
  const view = toStudentView({ ...dto, terms: [], termId: null, class: null, results: null, termProgress: [] }, null)
  assert.equal(view.group, null)
  assert.deepEqual(view.results, [])
  assert.deepEqual(view.counts, { pass: 0, fail: 0, missing: 0 })
  assert.equal(view.termProgress[0].total, 0)
})
