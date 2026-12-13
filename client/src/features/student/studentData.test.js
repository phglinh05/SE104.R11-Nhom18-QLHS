import assert from 'node:assert/strict'
import test from 'node:test'
import { assignRoster, assignTeacher, markKey, reportDraft, rules, saveClassDefinition, saveRegulations, seed } from '../admin/academics/academicData.js'
import { saveTeacherGrades } from '../teacher/teacherData.js'
import { allowsStudentQuery, studentView } from './studentData.js'

test('student projection returns only own details and denies a foreign query', () => {
  const view = studentView(seed, 'HS001', '1')
  assert.equal(view.student.id, 'HS001')
  for (const query of ['id=HS002', 'studentId=HS001&studentId=HS002', 'profileId=HS002', 'classId=11A1']) {
    assert.equal(allowsStudentQuery(new URLSearchParams(query), view), false)
  }
  assert.equal(allowsStudentQuery(new URLSearchParams('studentId=HS001&classId=10A1'), view), true)
  assert.equal(studentView(seed, 'missing', '1'), null)
  assert.equal(studentView({ ...seed, accounts: [{ role: 'STUDENT', profileId: 'HS001', locked: true }] }, 'HS001', '1'), null)
  assert.equal(view.students, undefined)
})

test('student results use own scores, preserve zero and missing, and follow the semester', () => {
  const full = studentView(seed, 'HS001', '1')
  assert.notEqual(full.semester.average, null)
  assert.equal(full.counts.missing, 0)
  assert.equal(studentView(seed, 'HS002', '1').counts.missing, 1)
  const empty = studentView(seed, 'HS001', '2')
  assert.equal(empty.semester.average, null)
  assert.equal(empty.counts.missing, empty.results.length)
  const slot = { classId: '10A1', subjectId: 'MH01', term: '1' }
  const assigned = assignTeacher(seed, { ...slot, teacherId: 'GV01' })
  const saved = saveTeacherGrades(assigned, 'GV01', { ...slot, draft: { HS001: ['0', '0'], HS002: ['0', ''] } })
  assert.equal(studentView(saved, 'HS001', '1').results[0].average, 0)
  assert.equal(studentView(saved, 'HS001', '1').results[0].status, 'fail')
  assert.equal(studentView(saved, 'HS002', '1').results[0].status, 'missing')
  assert.deepEqual(saved.marks[markKey('HS002', 'MH01', '1')], [0, null])
})

test('class and teacher display follow the shared roster and assignment updates', () => {
  const student = seed.students.find(row => !row.classId)
  assert.equal(studentView(seed, student.id, '1').group, undefined)
  const roster = assignRoster(seed, '10A1', [student.id])
  const withHomeroom = assignTeacher(roster, { classId: '10A1', teacherId: 'GV01' })
  const data = assignTeacher(withHomeroom, { classId: '10A1', subjectId: 'MH01', term: '1', teacherId: 'GV02' })
  const view = studentView(data, student.id, '1')
  assert.equal(view.group.name, '10A1')
  assert.equal(view.group.size, 3)
  assert.equal(view.group.homeroom, seed.teachers[0].name)
  assert.deepEqual(view.teaching, [{ id: 'MH01', subject: seed.subjects[0].name, teacher: seed.teachers[1].name }])
  assert.equal(studentView(data, student.id, '2').teaching.length, 0)
  assert.equal(data.reports, seed.reports)
  const updated = saveClassDefinition(data, { id: '10A1', name: '10A4', level: '10' })
  const changed = assignTeacher(assignTeacher(updated, { classId: '10A1', teacherId: 'GV03' }),
    { classId: '10A1', subjectId: 'MH01', term: '1', teacherId: 'GV01' })
  assert.deepEqual(studentView(changed, student.id, '1').group,
    { id: '10A1', name: '10A4', level: '10', size: 3, homeroom: seed.teachers[2].name })
  assert.equal(studentView(changed, student.id, '1').teaching[0].teacher, seed.teachers[0].name)
})

test('student summary applies independent thresholds without rewriting a saved report', () => {
  const marks = { ...seed.marks }
  for (const subject of seed.subjects) marks[markKey('HS001', subject.id, '2')] = [6, 6]
  const initial = { ...seed, marks }
  const snapshot = reportDraft(initial, { type: 'semester', term: '2' })
  const frozen = JSON.stringify(snapshot)
  const changed = saveRegulations({ ...initial, reports: [snapshot] }, { ...rules, semesterPass: 7 })
  const view = studentView(changed, 'HS001', '2')
  assert.equal(view.semester.average, 6)
  assert.equal(view.semester.pass, false)
  assert.deepEqual(view.counts, { pass: 5, fail: 0, missing: 0 })
  const stricter = saveRegulations(changed, { ...rules, subjectPass: 7 })
  assert.deepEqual(studentView(stricter, 'HS001', '2').counts, { pass: 0, fail: 5, missing: 0 })
  assert.equal(JSON.stringify(stricter.reports[0]), frozen)
})

test('student account projection exposes only safe metadata of the linked account', () => {
  const data = { ...seed, accounts: [
    { role: 'STUDENT', profileId: 'HS001', username: 'own-account', passwordHash: 'fake-hash', locked: false },
    { role: 'STUDENT', profileId: 'HS002', username: 'other-account', locked: false },
  ] }
  const own = studentView(data, 'HS001', '1')
  assert.deepEqual(own.account, { username: 'own-account', email: seed.students[0].email, role: 'STUDENT', locked: false })
  assert.equal(JSON.stringify(own).includes('other-account'), false)
  assert.equal(studentView(seed, 'HS001', '1').account, undefined)
})
