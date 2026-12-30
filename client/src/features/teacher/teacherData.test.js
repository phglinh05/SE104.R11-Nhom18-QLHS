import assert from 'node:assert/strict'
import test from 'node:test'
import { eligibleAccounts } from '../../pages/dev/useDevIdentity.js'
import { assignTeacher, initialDevData, markKey, reportDraft, rules, saveRegulations, seed } from '../admin/academics/academicData.js'
import { saveTeacherGrades, teacherReportRows, teacherScope } from './teacherData.js'

const teacher = 'GV01'
const slot = { classId: '10A1', subjectId: 'MH01', term: '1' }
const one = assignTeacher(seed, { ...slot, teacherId: teacher })
const both = assignTeacher(assignTeacher(one, { ...slot, classId: '10A2', teacherId: teacher }), { classId: '10A2', teacherId: teacher })

test('shared dev defaults exercise teaching, homeroom and incomplete grades without changing marks', () => {
  const scope = teacherScope(initialDevData, 'GV01', '1')
  assert.deepEqual(scope.homerooms.map(row => row.id), ['10A1'])
  assert.equal(scope.slots.find(row => row.key === '10A1/MH02/1').state, 'partial')
  assert.equal(scope.slots.find(row => row.key === '10A1/MH01/1').writable, false)
  assert.equal(teacherScope(initialDevData, 'GV03', '1').slots.length, 0)
  assert.equal(initialDevData.marks, seed.marks)
})

test('selectors enforce role, assignment, semester, homeroom and locked identity', () => {
  assert.equal(teacherScope(seed, teacher, '1').slots.length, 0)
  assert.equal(teacherScope(one, teacher, '2').slots.length, 0)
  assert.equal(teacherScope(one, teacher, '1').slots.length, 1)
  const scope = teacherScope(both, teacher, '1')
  assert.equal(scope.slots.filter(row => row.writable).length, 2)
  assert.deepEqual(scope.homerooms.map(row => row.id), ['10A2'])
  assert.ok(scope.students.every(row => ['10A1', '10A2'].includes(row.classId)))
  const data = { ...seed, accounts: [{ role: 'TEACHER', profileId: teacher, locked: true }] }
  assert.ok(!eligibleAccounts(data).some(row => row.profileId === teacher))
  assert.ok(!eligibleAccounts(seed).some(row => row.role === 'STUDENT'))
})

test('grade batch is atomic, keeps zero/null and rejects revoked or homeroom-only writes', () => {
  const batch = { ...slot, draft: { HS001: ['0', ''], HS002: ['5', '10'] } }
  const updated = saveTeacherGrades(one, teacher, batch)
  assert.deepEqual(updated.marks[markKey('HS001', 'MH01', '1')], [0, null])
  assert.deepEqual(updated.marks[markKey('HS002', 'MH01', '1')], [5, 10])
  assert.throws(() => saveTeacherGrades(one, teacher, { ...batch, draft: { ...batch.draft, HS002: ['5', '11'] } }), /từ 0 đến 10/)
  assert.throws(() => saveTeacherGrades(one, teacher, { ...batch, draft: { HS003: ['1', '2'] } }), /Thành viên/)
  assert.throws(() => saveTeacherGrades(both, teacher, { ...batch, classId: '10A2', subjectId: 'MH02' }), /Phân công/)
  assert.throws(() => saveTeacherGrades(assignTeacher(one, { ...slot, teacherId: 'GV02' }), teacher, batch), /Phân công/)
  assert.equal(one.marks, seed.marks)
})

test('report export limits rows and regulations do not change saved snapshots', () => {
  const historic = reportDraft(both, { type: 'subject', term: '1', subjectId: 'MH01' })
  const data = saveRegulations({ ...both, reports: [historic] }, { ...rules, subjectPass: 10 })
  const scope = teacherScope(data, teacher, '1')
  assert.deepEqual(teacherReportRows(historic, scope).map(row => row.id), ['10A1', '10A2'])
  assert.deepEqual(teacherReportRows(reportDraft(data, { type: 'semester', term: '1' }), scope).map(row => row.id), ['10A2'])
  assert.deepEqual(teacherReportRows(historic, teacherScope(data, 'GV03', '1')), [])
  assert.equal(reportDraft(data, { type: 'subject', term: '1', subjectId: 'MH01' }).thresholds.subjectPass, 10)
  assert.equal(data.reports[0].thresholds.subjectPass, 5)
})

test('quyền bổ sung mở đúng bảng điểm, không biến giáo viên thành chủ nhiệm', () => {
  const math = { classId: '10A2', subjectId: 'MH01' }
  const editing = { ...one, permissions: [{ id: 1, ...math, type: 'editGrades' }] }
  const slotOf = (data, key) => teacherScope(data, teacher, '1').slots.find(row => row.key === key)
  assert.deepEqual([slotOf(editing, '10A2/MH01/1').writable, slotOf(editing, '10A2/MH01/1').granted], [true, true])
  const member = seed.students.find(row => row.classId === '10A2')
  const batch = { ...math, term: '1', draft: { [member.id]: ['6', '7'] } }
  assert.deepEqual(saveTeacherGrades(editing, teacher, batch).marks[markKey(member.id, 'MH01', '1')], [6, 7])
  const viewing = { ...one, permissions: [{ id: 1, ...math, type: 'viewGrades' }] }
  assert.equal(slotOf(viewing, '10A2/MH01/1').writable, false)
  assert.throws(() => saveTeacherGrades(viewing, teacher, batch), /Phân công/)
  const scope = teacherScope({ ...one, permissions: [{ id: 1, classId: '10A2', subjectId: '', type: 'viewClass' }] }, teacher, '1')
  assert.deepEqual([scope.homerooms.length, scope.fullClasses.map(row => row.id)], [0, ['10A2']])
  assert.ok(scope.slots.filter(row => row.group.id === '10A2').every(row => !row.writable && row.granted))
})
