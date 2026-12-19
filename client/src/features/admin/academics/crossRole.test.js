import assert from 'node:assert/strict'
import test from 'node:test'
import { sessionIdentity } from '../../../pages/dev/useDevIdentity.js'
import { studentView } from '../../student/studentData.js'
import { saveTeacherGrades, teacherReportRows, teacherScope } from '../../teacher/teacherData.js'
import { saveAccount, setAccountLocked } from './accountData.js'
import { assignRoster, assignTeacher, checkGradeDraft, initialDevData, markKey, readAcademicData, reportDraft, rules, saveRegulations, seed, validateStudent } from './academicData.js'

const slot = { classId: '10A1', subjectId: 'MH01', term: '1' }

test('admission through cross-role results and immutable subject report', () => {
  const student = { id: 'HS-CHECKPOINT', name: 'Học sinh kiểm thử', birth: '2010-06-12',
    gender: 'Nam', address: 'Địa chỉ mẫu', email: 'checkpoint@example.test', classId: '' }
  assert.equal(validateStudent({ ...student, birth: '2015-06-12' }, seed.students, student.id, 2026)?.field, 'birth')
  assert.equal(validateStudent(student, seed.students, student.id, 2026), null)

  const admitted = { ...seed, students: [...seed.students, student] }
  const size = admitted.students.filter(row => row.classId === slot.classId).length
  assert.throws(() => assignRoster({ ...admitted, regulations: { capacity: size } }, slot.classId, [student.id]), /sĩ số/)
  const roster = assignRoster(admitted, slot.classId, [student.id])
  const assigned = assignTeacher(roster, { ...slot, teacherId: 'GV01' })
  const data = saveAccount(assigned, { id: 'TK-CHECKPOINT', username: 'checkpoint', role: 'STUDENT', profileId: student.id }, 'ADMIN')
  const session = { accountId: 'TK-CHECKPOINT', role: 'STUDENT', profileId: student.id }
  assert.equal(sessionIdentity(data, session).profile.id, student.id)
  assert.throws(() => saveTeacherGrades(data, 'GV02', { ...slot, draft: { [student.id]: ['0', '9'] } }), /Phân công/)

  const partial = saveTeacherGrades(data, 'GV01', { ...slot, draft: { [student.id]: ['0', ''] } })
  assert.deepEqual(partial.marks[markKey(student.id, 'MH01', '1')], [0, null])
  const complete = saveTeacherGrades(partial, 'GV01', { ...slot, draft: { [student.id]: ['0', '9'] } })
  assert.equal(studentView(complete, session.profileId, '1').results[0].average, 6)
  const snapshot = reportDraft(complete, { type: 'subject', term: '1', subjectId: 'MH01' })
  const saved = JSON.stringify(snapshot)
  const updated = saveRegulations({ ...complete, reports: [snapshot] }, { ...rules, subjectPass: 10 })
  assert.equal(JSON.stringify(updated.reports[0]), saved)
  assert.equal(reportDraft(updated, { type: 'subject', term: '1', subjectId: 'MH01' }).thresholds.subjectPass, 10)
})

test('roster, teacher assignment, marks and locked account propagate across three roles', () => {
  const student = seed.students.find(row => !row.classId)
  const assigned = assignTeacher(assignRoster(seed, slot.classId, [student.id]), { ...slot, teacherId: 'GV01' })
  const withAccount = saveAccount(assigned, { id: 'TK-AUDIT', username: 'audit', role: 'STUDENT', profileId: student.id }, 'ADMIN')
  assert.ok(teacherScope(withAccount, 'GV01', '1').students.some(row => row.id === student.id))
  assert.ok(!teacherScope(withAccount, 'GV02', '1').students.some(row => row.id === student.id))
  assert.equal(studentView(withAccount, student.id, '1').teaching[0].teacher, assigned.teachers[0].name)
  const scores = saveTeacherGrades(withAccount, 'GV01', { ...slot, draft: { [student.id]: ['0', '9'] } })
  assert.deepEqual(scores.marks[markKey(student.id, 'MH01', '1')], [0, 9])
  assert.equal(studentView(scores, student.id, '1').results[0].average, 6)
  const revoked = assignTeacher(scores, { ...slot, teacherId: '' })
  assert.throws(() => saveTeacherGrades(revoked, 'GV01', { ...slot, draft: { [student.id]: ['10', '10'] } }), /Phân công/)
  const locked = setAccountLocked(revoked, 'TK-AUDIT', true, 'ADMIN')
  assert.equal(studentView(locked, student.id, '1'), null)
  const session = { accountId: 'TK-AUDIT', role: 'STUDENT', profileId: student.id }
  assert.equal(sessionIdentity(withAccount, session).profile.id, student.id)
  assert.equal(sessionIdentity(locked, session), null)
  assert.equal(sessionIdentity(withAccount, { ...session, profileId: 'HS001' }), null)
  assert.equal(sessionIdentity(withAccount, { ...session, role: 'TEACHER' }), null)
  assert.equal(studentView(setAccountLocked(locked, 'TK-AUDIT', false, 'ADMIN'), student.id, '1').results[0].average, 6)
})

test('report snapshots survive policy and mark changes and teacher export limits report rows', () => {
  const assigned = assignTeacher(seed, { ...slot, teacherId: 'GV01' })
  const snapshot = reportDraft(assigned, { type: 'subject', term: '1', subjectId: 'MH01' })
  const frozen = JSON.stringify(snapshot)
  const policy = saveRegulations({ ...assigned, reports: [snapshot] }, { ...rules, subjectPass: 10, semesterPass: 9 })
  const scores = saveTeacherGrades(policy, 'GV01', { ...slot, draft: { HS001: ['0', '0'] } })
  assert.equal(JSON.stringify(scores.reports[0]), frozen)
  assert.deepEqual(teacherReportRows(snapshot, teacherScope(scores, 'GV01', '1')).map(row => row.id), ['10A1'])
  assert.equal(studentView(scores, 'HS001', '1').results[0].status, 'fail')
})

test('stale draft cannot replace another tab’s marks', () => {
  const batch = { ...slot, draft: { HS001: ['0', '8'] } }
  const baseline = { HS001: seed.marks[markKey('HS001', 'MH01', '1')] }
  const assigned = assignTeacher(seed, { ...slot, teacherId: 'GV01' })
  const changed = saveTeacherGrades(assigned, 'GV01', { ...slot, draft: { HS001: ['9', '9'] } })
  assert.doesNotThrow(() => checkGradeDraft(assigned, batch, baseline))
  assert.throws(() => checkGradeDraft(changed, batch, baseline), /phiên khác/)
  assert.deepEqual(changed.marks[markKey('HS001', 'MH01', '1')], [9, 9])
})

test('invalid snapshot is flagged rather than treated as an empty writable store', () => {
  let raw = null
  const previousWindow = globalThis.window
  globalThis.window = { localStorage: { getItem: () => raw } }
  try {
    assert.equal(readAcademicData().data, initialDevData)
    for (raw of ['{', 'null', '{}', JSON.stringify({ ...seed, marks: [] })]) {
      assert.equal(readAcademicData().loadError, true)
    }
    raw = JSON.stringify(seed)
    assert.deepEqual(readAcademicData(), { data: seed })
  } finally {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})
