import assert from 'node:assert/strict'
import test from 'node:test'
import { chooseTerm, toStudentView } from './serverStudentData.js'

const dto = {
  student: { id: 7, name: 'Nguyễn Gia An', gender: 'Nữ', birth: '2011-03-12', address: 'TP. Hồ Chí Minh', email: 'hs7@example.test' },
  account: { username: 'hs001', email: 'hs7@example.test' },
  terms: [{ termId: 12, number: 2, yearStart: 2026, classId: 5, className: '10A1' },
    { termId: 11, number: 1, yearStart: 2026, classId: 5, className: '10A1' }],
  termId: 11,
  class: { id: 5, name: '10A1', level: '10', size: 2, homeroom: null,
    teachers: [{ subjectId: 1, subject: 'Toán', teacher: 'Trần Hồng Hà' }] },
  results: {
    term: { scoreTypes: [{ code: '15PHUT', name: 'Điểm 15 phút', columns: 1, weight: '1.00' }, { code: '1TIET', name: 'Điểm 1 tiết', columns: 1, weight: '2.00' }] },
    subjects: [
      { id: 1, name: 'Toán', scores: { '15PHUT': [9], '1TIET': [6] }, average: 7, status: 'passed' },
      { id: 2, name: 'Ngữ văn', scores: { '15PHUT': [0], '1TIET': [0] }, average: 0, status: 'failed' },
      { id: 3, name: 'Tin học', scores: { '15PHUT': [null], '1TIET': [8] }, average: null, status: 'missing' },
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
  assert.equal(view.results[1].scores[0], 0)
  assert.equal(view.results[2].scores[0], null)
  assert.deepEqual(view.scoreColumns.map(row => row.label), ['Điểm 15 phút', 'Điểm 1 tiết'])
  assert.deepEqual(view.counts, { pass: 1, fail: 1, missing: 1 })
  assert.deepEqual(view.teaching, [{ id: 'MH001', subject: 'Toán', teacher: 'Trần Hồng Hà' }])
  assert.deepEqual(view.termProgress, [{ term: '1', placed: true, total: 3, entered: true, complete: 2 },
    { term: '2', placed: true, total: 3, entered: false, complete: 0 }])
  assert.deepEqual(view.semester, { average: null, pass: false })
  assert.deepEqual([view.year, view.years], [2026, [2026]])
})

test('học sinh chưa xếp lớp, chưa có điểm', () => {
  const view = toStudentView({ ...dto, terms: [], termId: null, class: null, results: null, termProgress: [] }, null)
  assert.equal(view.group, null)
  assert.deepEqual(view.results, [])
  assert.deepEqual(view.counts, { pass: 0, fail: 0, missing: 0 })
  assert.equal(view.termProgress[0].total, 0)
})

test('chọn năm học và học kỳ để xem', () => {
  const terms = [{ termId: 21, number: 1, yearStart: 2027 }, ...dto.terms]
  const now = { terms, termId: 21 }
  assert.deepEqual(chooseTerm(now, null, null), { year: 2027, termId: 21, placed: true })
  assert.deepEqual(chooseTerm(now, '1', 2026), { year: 2026, termId: 11, placed: true })
  assert.deepEqual(chooseTerm(now, null, 2026), { year: 2026, termId: 12, placed: true })
  assert.deepEqual(chooseTerm(now, '2', 2027), { year: 2027, termId: 21, placed: false })
  assert.deepEqual(chooseTerm(now, '1', 1999), { year: 2027, termId: 21, placed: true })
  assert.deepEqual(chooseTerm({ terms: [], termId: null }, '2', null), { year: undefined, termId: null, placed: false })
})

test('lớp hiện tại không đổi theo học kỳ đang xem', () => {
  const view = toStudentView({ ...dto, class: null, results: null, currentClass: { id: 5, name: '10A1', level: '10', homeroom: null } }, '2')
  assert.equal(view.group, null)
  assert.equal(view.current.name, '10A1')
})
