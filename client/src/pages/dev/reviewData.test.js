import assert from 'node:assert/strict'
import test from 'node:test'
import { markKey, seed, slotKey } from '../../features/admin/academics/academicData.js'
import { studentView } from '../../features/student/studentData.js'
import { teacherScope } from '../../features/teacher/teacherData.js'
import { planReviewData } from './reviewData.js'
import { sessionIdentity } from './useDevIdentity.js'

test('review additions are shared and repeat-safe on an old snapshot', () => {
  const plan = planReviewData(seed)
  assert.ok(plan.additions.length > 0)
  for (const term of ['1', '2']) {
    const view = studentView(plan.next, 'HS001', term)
    assert.equal(view.counts.missing, 0)
    assert.ok(view.account.username)
    assert.equal(view.teaching.length, seed.subjects.length)
    assert.equal(view.group.homeroom, 'Nguyễn Minh An')
    assert.equal(teacherScope(plan.next, 'GV01', term).slots.filter(row => row.writable).length, seed.subjects.length)
  }
  assert.equal(studentView(plan.next, 'HS001', '2').results[0].shortScore, 0)
  assert.equal(sessionIdentity(plan.next, { accountId: 'TK-REVIEW-GV01', role: 'TEACHER', profileId: 'GV01' }).profile.id, 'GV01')
  assert.equal(planReviewData(plan.next).next, plan.next)
})

test('existing marks, empty slots, accounts and reports remain intact', () => {
  const mark = markKey('HS001', 'MH01', '2')
  const slot = slotKey('10A1', 'MH01', '2')
  const { next } = planReviewData(seed)
  const data = { ...next, marks: { ...next.marks, [mark]: [9, null] },
    assignments: { ...next.assignments, [slot]: '' }, reports: [{ id: 'snapshot' }] }
  const plan = planReviewData(data)
  assert.deepEqual(plan.next.marks[mark], [9, null])
  assert.equal(plan.next.assignments[slot], '')
  assert.equal(plan.next.accounts, data.accounts)
  assert.equal(plan.next.reports, data.reports)
  assert.equal(plan.next, data)
  assert.ok(plan.notices.length >= 2)
})

test('review stops when the reference student has moved', () => {
  const data = { ...seed, students: seed.students.map(row => row.id === 'HS001' ? { ...row, classId: '10A2' } : row) }
  const plan = planReviewData(data)
  assert.equal(plan.next, data)
  assert.equal(plan.additions.length, 0)
  assert.equal(plan.notices.length, 1)
})
