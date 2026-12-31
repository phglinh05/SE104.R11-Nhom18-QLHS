import assert from 'node:assert/strict'
import test from 'node:test'
import { assignRoster, assignTeacher, averageFormula, boardStatus, classIn, currentRules, displayScore, fitsLevel, hasFinished, markKey, reaches, regulationErrors, removeClass, removeSubject, reportDraft, rules, saveClassDefinition, saveGradeboard, saveRegulations, saveSubject, scoreColumns, seed, semesterResult, setStudentLeave, slotKey, studentIssue, subjectAverage, transferStudent, validateStudent } from './academicData.js'
import { dashboardData } from '../dashboard/adminDashboardData.js'
import { accountIdentity, accountsOf, canManageSystem, saveAccount, setAccountLocked } from './accountData.js'

test('saved regulations drive admissions and capacity without removing students', () => {
  assert.deepEqual(currentRules(seed), rules)
  assert.throws(() => saveRegulations(seed, { ...rules, minAge: 21 }))
  assert.throws(() => saveRegulations(seed, { ...rules, capacity: 1.5 }))
  const data = saveRegulations(seed, { ...rules, minAge: 16, capacity: 2 })
  assert.throws(() => saveRegulations(seed, { ...rules, capacity: 1 }), /10A1/)
  const student = { ...seed.students[0], birth: '2011-12-31' }
  assert.equal(validateStudent(student, [], undefined, 2026, currentRules(data)).field, 'birth')
  assert.equal(validateStudent(student, [student], student.id, 2026, currentRules(data)), null)
  const group = data.classes[0]
  assert.throws(() => assignRoster(data, group.id, [data.students.find(row => !row.classId).id]), /sĩ số/)
  const renamed = saveClassDefinition(data, { ...group, name: '10A9' })
  assert.equal(renamed.classes[0].name, '10A9')
  assert.equal(renamed.students, seed.students)
})

test('new reports use independently saved thresholds and preserve previous results', () => {
  const query = { type: 'subject', term: '1', subjectId: 'MH01', level: '' }
  const historical = reportDraft(seed, query)
  const first = saveRegulations({ ...seed, reports: [historical] }, { ...rules, subjectPass: 10 })
  const second = saveRegulations(first, { ...currentRules(first), semesterPass: 9 })
  assert.deepEqual(reportDraft(first, query).thresholds, { subjectPass: 10, semesterPass: 5 })
  assert.deepEqual(reportDraft(second, { type: 'semester', term: '1' }).thresholds, { subjectPass: 10, semesterPass: 9 })
  assert.equal(second.reports[0], historical)
  assert.deepEqual(JSON.parse(JSON.stringify(second)).reports[0], historical)
})

test('account administration validates identity, role, and last administrator', () => {
  const [admin] = accountsOf(seed)
  const teacher = { id: 'T', role: 'TEACHER', username: 'giaovien', profileId: seed.teachers[0].id }
  const student = { id: 'S', role: 'STUDENT', username: 'hocsinh', profileId: seed.students[0].id }
  for (const role of ['TEACHER', 'STUDENT']) {
    assert.equal(canManageSystem(role), false)
    assert.throws(() => saveAccount(seed, teacher, role), /quyền/)
  }
  assert.throws(() => saveAccount(seed, { ...teacher, profileId: student.profileId }, 'ADMIN'), /hồ sơ/)
  assert.throws(() => setAccountLocked(seed, admin.id, true, 'ADMIN'), /ít nhất/)
  assert.throws(() => saveAccount(seed, { ...student, id: admin.id }, 'ADMIN'), /đổi vai trò/)
  const withTeacher = saveAccount(seed, teacher, 'ADMIN')
  const linked = saveAccount(withTeacher, student, 'ADMIN')
  assert.throws(() => saveAccount(linked, { ...teacher, profileId: seed.teachers[1].id }, 'ADMIN'), /hồ sơ liên kết/)
  assert.equal(accountIdentity(linked, teacher).name, seed.teachers[0].name)
  assert.equal(accountIdentity(linked, student).name, seed.students[0].name)
  assert.throws(() => saveAccount(withTeacher, { ...student, username: 'GIAOVIEN' }, 'ADMIN'), /tồn tại/)
  assert.throws(() => saveAccount(withTeacher, { ...teacher, id: 'dup', username: 'dup' }, 'ADMIN'), /Email|Hồ sơ/)
  const locked = setAccountLocked(linked, 'T', true, 'ADMIN')
  assert.equal(accountsOf(locked).find(row => row.id === 'T').locked, true)
  assert.equal(locked.teachers, linked.teachers)
  assert.equal(locked.marks, linked.marks)
  assert.deepEqual(setAccountLocked(locked, 'T', false, 'ADMIN'), linked)
})

test('teacher assignments validate references, reject duplicate homerooms and replace a teaching slot', () => {
  const [first, second] = seed.classes
  const [teacher, replacement] = seed.teachers
  const subject = seed.subjects[0]
  const initial = assignTeacher(seed, { classId: first.id, teacherId: teacher.id })
  assert.throws(() => assignTeacher(initial, { classId: second.id, teacherId: teacher.id }), /chủ nhiệm/)
  assert.throws(() => assignTeacher(initial, { classId: 'missing', teacherId: teacher.id }), /lớp/)
  const slot = { classId: first.id, subjectId: subject.id, term: '1' }
  const assigned = assignTeacher(initial, { ...slot, teacherId: teacher.id })
  const changed = assignTeacher(assigned, { ...slot, teacherId: replacement.id })
  assert.deepEqual(changed.assignments, { [slotKey(first.id, subject.id, '1')]: replacement.id })
  assert.throws(() => assignTeacher(changed, { ...slot, term: '3', teacherId: teacher.id }), /không hợp lệ/)
})

test('subject changes retain existing marks and report snapshots', () => {
  const snapshot = reportDraft(seed, { type: 'subject', term: '1', subjectId: 'MH01' })
  const current = { ...seed, reports: [snapshot] }
  assert.throws(() => saveSubject(current, { id: 'new', name: 'toan', active: true }), /tồn tại/)
  const retired = saveSubject(current, { id: 'MH01', name: 'Toán học', active: false })
  assert.equal(retired.subjects[0].name, 'Toán học')
  assert.equal(retired.reports[0].subjectName, 'Toán')
  assert.equal(retired.marks, current.marks)
  assert.throws(() => assignTeacher(retired, { classId: '10A1', subjectId: 'MH01', term: '1', teacherId: 'GV01' }), /không hợp lệ/)
  assert.equal(saveSubject(retired, { ...retired.subjects[0], active: true }).subjects[0].active, true)
})

test('gradebook accepts zero and ten, preserves null and rejects invalid batches', () => {
  const context = { classId: '10A1', subjectId: 'MH01', term: '1' }
  const saved = saveGradeboard(seed, { ...context, draft: { HS001: ['0', '10'], HS002: ['', '5'] } })
  assert.deepEqual(saved.marks[markKey('HS001', 'MH01', '1')], [0, 10])
  assert.deepEqual(saved.marks[markKey('HS002', 'MH01', '1')], [null, 5])
  assert.equal(boardStatus([[0, 10], [null, 5]]), 'partial')
  assert.equal(boardStatus([[0, 10]]), 'complete')
  assert.equal(boardStatus([[null, null]]), 'empty')
  for (const invalid of ['-1', '11', 'Infinity', 'NaN', 'abc']) {
    assert.throws(() => saveGradeboard(seed, { ...context, draft: { HS001: ['0', '10'], HS002: ['5', invalid] } }), /từ 0 đến 10/)
  }
  assert.throws(() => saveGradeboard(seed, { ...context, draft: { HS004: ['0', '10'] } }), /Thành viên/)
})

test('BM5 thresholds can differ and an empty class has no rate', () => {
  const data = { ...seed, marks: { ...seed.marks } }
  for (const subject of seed.subjects) data.marks[markKey('HS001', subject.id, '1')] = [6, 6]
  const policy = { subjectPass: 5, semesterPass: 7 }
  const subject = reportDraft(data, { type: 'subject', term: '1', subjectId: 'MH01' }, policy)
  const term = reportDraft(data, { type: 'semester', term: '1' }, policy)
  assert.ok(subject.rows[0].pass >= 1)
  assert.equal(term.rows[0].pass, 0)
  assert.equal(term.rows.at(-1).rate, null)
  assert.deepEqual(term.thresholds, policy)
  data.marks[markKey('HS001', 'MH01', '1')] = [10, 10]
  assert.equal(term.rows[0].pass, 0)
})

test('BM1 uses calendar year and rejects duplicate admissions', () => {
  const student = { ...seed.students[0], birth: '2011-12-31' }
  assert.equal(studentIssue(student, [], undefined, 2026), '')
  assert.match(studentIssue({ ...student, birth: '2012-01-01' }, [], undefined, 2026), /Tuổi/)
  assert.match(studentIssue(student, [student], undefined, 2026), /trùng/)
  assert.equal(studentIssue(student, [student], student.id, 2026), '')
})

test('BM2 rejects reassignment from another class and validates capacity', () => {
  const classId = seed.classes[0].id
  const unassigned = seed.students.find(student => !student.classId)
  const other = seed.students.find(student => student.classId && student.classId !== classId)
  const updated = assignRoster(seed, classId, [unassigned.id])
  const existing = seed.students.filter(student => student.classId === classId)
  assert.equal(updated.students.filter(student => student.classId === classId).length, existing.length + 1)
  assert.ok(existing.every(student => updated.students.includes(student)))
  assert.throws(() => assignRoster(seed, classId, [other.id]), /thay đổi/)
  assert.throws(() => assignRoster(seed, classId, Array.from({ length: rules.capacity + 1 }, (_, i) => String(i))), /sĩ số/)
})

test('BM2 assigns exactly to capacity and preserves the previous snapshot on failure', () => {
  const classId = seed.classes[0].id
  const residents = Array.from({ length: rules.capacity - 2 }, (_, i) => ({ id: 'resident-' + i, classId }))
  const students = [...residents, { id: 'A', classId: '' }, { id: 'B', classId: '' }, { id: 'C', classId: '' }]
  const data = { ...seed, students }
  assert.throws(() => assignRoster(data, classId, ['A', 'A']), /trùng lặp/)
  assert.throws(() => assignRoster(data, 'unknown', ['A']), /Không tìm thấy/)
  assert.throws(() => assignRoster(data, classId, ['A', 'unknown']), /thay đổi/)
  assert.throws(() => assignRoster(data, classId, ['A', 'B', 'C']), /sĩ số/)
  assert.equal(data.students.filter(student => student.classId).length, rules.capacity - 2)
  const assigned = assignRoster(data, classId, ['A', 'B'])
  assert.equal(assigned.students.filter(student => student.classId === classId).length, rules.capacity)
  assert.throws(() => assignRoster(assigned, classId, ['C']), /sĩ số/)
  assert.equal(dashboardData(assigned, 1).unassigned, 1)
  assert.equal(dashboardData(assigned, 1).distribution[0].count, rules.capacity)
})

test('BM4 keeps zero distinct from missing and weights the period test', () => {
  assert.equal(subjectAverage([0, 0]), 0)
  assert.equal(subjectAverage([6, 9]), 8)
  assert.equal(subjectAverage([null, 10]), null)
  assert.equal(subjectAverage([11, 10]), null)
})

test('BM5.2 requires every applicable subject to pass and BM5 uses class size', () => {
  const first = seed.students[0]
  const second = seed.students[1]
  const data = { ...seed, students: [first, second], marks: {} }
  for (const subject of seed.subjects) data.marks[markKey(first.id, subject.id, '1')] = [10, 10]
  const draft = reportDraft(data, { type: 'semester', term: '1', level: '10' })
  assert.equal(draft.rows[0].size, 2)
  assert.equal(draft.rows[0].rate, 50)
  assert.equal(draft.rows[0].missing, 1)
  data.marks[markKey(first.id, seed.subjects[0].id, '1')] = [4, 4]
  assert.ok(semesterResult(data, first.id, '1').average > rules.semesterPass)
  assert.equal(semesterResult(data, first.id, '1').pass, false)
  assert.equal(semesterResult(data, second.id, '1').average, null)
  assert.equal(draft.rows[0].rate, 50)
})

test('tên lớp theo khối, xóa lớp/môn chưa dùng và chuyển lớp', () => {
  assert.throws(() => saveClassDefinition(seed, { id: 'x', name: '11A5', level: '10' }), /bắt đầu bằng 10/)
  assert.throws(() => saveClassDefinition(seed, { ...seed.classes[0], name: '11A9', level: '11' }), /không đổi khối/)
  assert.throws(() => removeClass(seed, '10A1'), /còn học sinh/)
  assert.throws(() => removeSubject(seed, 'MH01'), /đã có điểm/)
  const empty = seed.classes.find(group => !seed.students.some(row => row.classId === group.id))
  const assigned = assignTeacher(seed, { classId: empty.id, subjectId: 'MH01', term: '1', teacherId: 'GV01' })
  assert.deepEqual(removeClass(assigned, empty.id).assignments, {})
  assert.throws(() => transferStudent(seed, 'HS001', '11A1'), /cùng khối/)
  assert.throws(() => transferStudent({ ...seed, regulations: { capacity: 2 } }, 'HS001', '10A2'), /đủ sĩ số/)
  const moved = transferStudent(seed, 'HS001', '10A2')
  assert.equal(moved.students[0].classId, '10A2')
  assert.equal(moved.marks, seed.marks)
  assert.equal(classIn({ classId: 'B', termClasses: { 1: 'A', 2: 'B' } }, '1'), 'A')
})

test('học sinh có kết quả năm trước chỉ xếp được vào khối đã xét', () => {
  const row = { ...seed.students.find(item => !item.classId), previous: { outcome: 'promoted', nextLevel: '11' } }
  const data = { ...seed, students: [row] }
  assert.throws(() => assignRoster(data, '10A1', [row.id]), /kết quả xét lên lớp/)
  assert.equal(assignRoster(data, '11A1', [row.id]).students[0].classId, '11A1')
  assert.equal(dashboardData({ ...data, students: [{ ...row, previous: { outcome: 'completed', nextLevel: null } }] }, 1).unassigned, 0)
})

test('nghỉ học giữ điểm, rời lớp, khóa tài khoản và trở lại lớp cũ khi đi học lại', () => {
  const data = { ...seed, accounts: [{ id: 'S', role: 'STUDENT', profileId: 'HS001', locked: false }] }
  const leave = { date: '2026-12-01', reason: 'Nghỉ học' }
  assert.throws(() => setStudentLeave(data, 'HS001', leave, '2026-11-30'), /sau hôm nay/)
  const left = setStudentLeave(data, 'HS001', leave, '2026-12-30')
  assert.equal(left.students[0].classId, '')
  assert.equal(left.marks, data.marks)
  assert.equal(left.accounts[0].locked, true)
  assert.equal(dashboardData(left, 1).unassigned, dashboardData(data, 1).unassigned)
  assert.throws(() => assignRoster(left, '10A1', ['HS001']), /nghỉ học/)
  assert.equal(setStudentLeave(left, 'HS001', null).students[0].classId, '10A1')
})

test('xét đạt theo điểm đã làm tròn 2 chữ số, đúng bằng số hiển thị', () => {
  const near = subjectAverage([4.99, 5])
  assert.equal(displayScore(near), '5')
  assert.equal(reaches(near, 5), true)
  assert.equal(displayScore(4.99), '4,99')
  assert.equal(reaches(4.99, 5), false)
  assert.equal(displayScore(1.665), '1,67')
  assert.equal(reaches(null, 0), false)
})

test('học kỳ đã chốt giữ điểm đạt cũ và không cho sửa', () => {
  const data = { ...seed, regulations: { ...rules, subjectPass: 8 }, closedTerms: ['1'], termRules: { 1: { subjectPass: 5, semesterPass: 5 } } }
  assert.equal(currentRules(data, '1').subjectPass, 5)
  assert.equal(currentRules(data, '2').subjectPass, 8)
  assert.equal(reportDraft(data, { type: 'semester', term: '1' }).thresholds.subjectPass, 5)
  const student = seed.students.find(row => row.classId === '10A1')
  const batch = { classId: '10A1', subjectId: 'MH01', draft: { [student.id]: ['9', '9'] } }
  assert.throws(() => saveGradeboard(data, { ...batch, term: '1' }), /đã chốt/)
  assert.ok(saveGradeboard(data, { ...batch, term: '2' }))
  assert.throws(() => assignTeacher(data, { classId: '10A1', subjectId: 'MH01', term: '1', teacherId: 'GV01' }), /đã chốt/)
})

test('buộc thôi học có ghi chú; người đã tốt nghiệp không xếp lớp, không cho nghỉ', () => {
  const [student] = seed.students
  const next = setStudentLeave(seed, student.id, { date: '2026-01-05', reason: 'Buộc thôi học', note: 'QĐ 12' }, '2026-02-01')
  assert.deepEqual(next.students[0].left, { date: '2026-01-05', reason: 'Buộc thôi học', note: 'QĐ 12', classId: student.classId })
  const graduate = { ...student, classId: '', graduated: '2026-06-10', previous: { outcome: 'completed', nextLevel: null } }
  assert.equal(hasFinished(graduate), true)
  assert.equal(hasFinished({ ...graduate, classId: '12A1' }), false)
  assert.equal(fitsLevel(graduate, '12'), false)
  assert.throws(() => setStudentLeave({ ...seed, students: [graduate] }, graduate.id, { date: '2026-01-05', reason: 'Nghỉ học' }, '2026-02-01'), /tốt nghiệp/)
})

test('Quy định điểm số: đổi số cột, hệ số, điểm tối thiểu và tối đa', () => {
  const change = (code, value, base = rules) => ({ ...base, scoreTypes: base.scoreTypes.map(row => row.code === code ? { ...row, ...value } : row) })
  const more = change('CUOIKY', { columns: 1 }, change('15PHUT', { columns: 2 }))
  assert.deepEqual(scoreColumns(more.scoreTypes).map(row => row.label), ['Điểm 15 phút (1)', 'Điểm 15 phút (2)', 'Điểm 1 tiết', 'Điểm cuối kỳ'])
  assert.equal(averageFormula(more.scoreTypes), 'TB môn = (Tổng 2 cột Điểm 15 phút + Điểm 1 tiết × 2 + Điểm cuối kỳ × 3) / 7.')
  assert.equal(subjectAverage([8, 7, 6, 5], more.scoreTypes), 6)
  assert.equal(subjectAverage([8, null, 6, 5], more.scoreTypes), null)
  const data = saveRegulations(seed, more)
  const key = markKey('HS001', 'MH01', '1')
  assert.deepEqual(data.marks[key], [seed.marks[key][0], null, seed.marks[key][1], null])
  assert.equal(semesterResult(data, 'HS001', '1').average, null)
  assert.throws(() => saveRegulations(data, change('15PHUT', { columns: 0 }, more)), /đã có điểm/)
  assert.deepEqual(saveRegulations(data, rules).marks[key], seed.marks[key])
  const errors = value => Object.keys(regulationErrors({ ...rules, ...value }))
  assert.deepEqual(errors({}), [])
  assert.deepEqual(errors({ minScore: 5, maxScore: 5 }), ['maxScore'])
  assert.deepEqual(errors({ maxScore: 4 }), ['subjectPass', 'semesterPass'])
  assert.deepEqual(errors({ minScore: -1 }), ['minScore'])
  assert.deepEqual(errors(change('1TIET', { columns: 1.5, weight: 0 })), ['columns-1TIET', 'weight-1TIET'])
  assert.deepEqual(errors(change('1TIET', { columns: 0 }, change('15PHUT', { columns: 0 }))), ['columns-15PHUT'])
})
