import assert from 'node:assert/strict'
import test from 'node:test'
import { awaitingGraduation, classesFor, missingIn, outcomeText, suggestPlacements } from './promotionData.js'

const student = (id, className, nextLevel, nextClassId = null) => ({ id, className, level: className.slice(0, 2), nextLevel, nextClassId })

test('gợi ý lớp năm sau theo kết quả xét và chỗ trống', () => {
  const view = { capacity: 2, classes: [
    { id: 1, name: '10A1', level: '10', size: 0 }, { id: 2, name: '11A1', level: '11', size: 1 }, { id: 3, name: '11A2', level: '11', size: 0 }],
  students: [student(1, '10A1', '11'), student(2, '10A1', '11'), student(3, '10A4', '11'), student(4, '10A1', '10'),
    student(5, '12A1', null), student(6, '10A1', '11', 2), student(7, '10A2', '11')] }
  assert.deepEqual(suggestPlacements(view), { 1: 2, 2: 3, 3: 3, 4: 1 })
  assert.deepEqual(suggestPlacements(view, { 7: 2 }), { 7: 2, 1: 3, 2: 3, 4: 1 })
  assert.deepEqual(classesFor(view, view.students[4]), [])
})

test('nhãn kết quả, số lần ở lại và danh sách chờ tốt nghiệp', () => {
  assert.equal(outcomeText({ outcome: 'retained', repeats: 0 }), 'Ở lại lớp')
  assert.equal(outcomeText({ outcome: 'retained', repeats: 1 }), 'Ở lại lớp (lần 2)')
  assert.equal(outcomeText({ outcome: 'promoted', repeats: 1 }), 'Được lên lớp')
  assert.equal(outcomeText({ outcome: 'completed', graduated: '2027-06-10' }), 'Đã tốt nghiệp')
  const students = [{ id: 1, outcome: 'completed', graduated: null, terms: [{ number: 1, status: 'passed' }] },
    { id: 2, outcome: 'completed', graduated: '2027-06-10', terms: [] }, { id: 3, outcome: 'pending', terms: [{ number: 1, status: 'missing' }] }]
  assert.deepEqual(awaitingGraduation(students).map(row => row.id), [1])
  assert.deepEqual([missingIn(students, 1), missingIn(students, 2)], [1, 0])
})
