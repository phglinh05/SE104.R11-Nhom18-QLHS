import assert from 'node:assert/strict'
import test from 'node:test'
import { parseScore, saveGradeboard, semesterResult } from '../admin/academics/academicData.js'
import { gradeRequests, toTeacherData } from './serverTeacherData.js'
import { saveTeacherGrades, teacherScope } from './teacherData.js'

const dto = {
  teacher: { id: 1, name: 'Nguyễn Minh An', email: 'gv01@example.test' }, account: { username: 'gv01', email: 'gv01@example.test' },
  currentTermId: 11, policy: { subjectPass: '5.00', semesterPass: '5.00', minScore: '0.00', maxScore: '10.00' },
  terms: [{
    id: 11, number: 1, scoreTypes: [{ code: '15PHUT', name: 'Điểm 15 phút', columns: 1, weight: '1.00' }, { code: '1TIET', name: 'Điểm 1 tiết', columns: 1, weight: '2.00' }], closed: false,
    classes: [{ id: 5, name: '10A1', level: '10', active: true, homeroomTeacherId: 1, homeroomTeacher: 'Nguyễn Minh An' },
      { id: 6, name: '10A2', level: '10', active: true, homeroomTeacherId: null, homeroomTeacher: null }],
    students: [{ id: 7, name: 'An', classId: 5 }, { id: 8, name: 'Bình', classId: 5 }, { id: 9, name: 'Chi', classId: 6 }],
    subjects: [{ id: 1, name: 'Toán', active: true, counted: true }, { id: 2, name: 'Vật lí', active: true, counted: true }],
    teaching: [{ classId: 5, subjectId: 1, teacherId: 1, teacher: 'Nguyễn Minh An' }, { classId: 5, subjectId: 2, teacherId: 2, teacher: 'Trần Hồng Hà' },
      { classId: 6, subjectId: 1, teacherId: 1, teacher: 'Nguyễn Minh An' }],
    gradebooks: [{ classId: 5, subjectId: 1, version: 3 }],
    grades: [{ classId: 5, subjectId: 1, studentId: 7, scores: { '15PHUT': ['0.00'], '1TIET': ['7.50'] } },
      { classId: 5, subjectId: 1, studentId: 8, scores: { '15PHUT': ['8.00'] } }],
    reports: [],
  }, { id: 12, number: 2, closed: true, classes: [], students: [], subjects: [], teaching: [], gradebooks: [], grades: [], reports: [] }],
}

test('dữ liệu máy chủ tạo đúng phạm vi, tiến độ và giữ 0 khác ô trống', () => {
  const data = toTeacherData(dto, '1')
  const scope = teacherScope(data, 'GV001', '1')
  assert.deepEqual(scope.classes.map(row => row.id), ['LOP005', 'LOP006'])
  assert.deepEqual(scope.homerooms.map(row => row.id), ['LOP005'])
  assert.deepEqual(data.marks['HS007/MH001/1'], [0, 7.5])
  assert.deepEqual(data.marks['HS008/MH001/1'], [8, null])
  const math = scope.slots.find(row => row.key === 'LOP005/MH001/1')
  assert.deepEqual([math.state, math.completed, math.writable], ['partial', 1, true])
  assert.equal(scope.slots.find(row => row.key === 'LOP005/MH002/1').writable, false)
  assert.equal(toTeacherData(dto, '2').closed, true)
  assert.equal(teacherScope(toTeacherData(dto, '2'), 'GV001', '2').slots.length, 0)
})

test('lưu điểm chỉ gửi dòng thay đổi kèm version của bảng điểm', () => {
  const before = toTeacherData(dto, '1')
  const batch = { classId: 'LOP005', subjectId: 'MH001', term: '1', draft: { HS007: ['0', '7,5'], HS008: ['10', ''] } }
  assert.deepEqual(gradeRequests(dto, '1', before, saveTeacherGrades(before, 'GV001', batch)), [{ url: '/classes/5/gradebook',
    body: { termId: 11, subjectId: 1, version: 3, entries: [{ studentId: 8, scores: { '15PHUT': ['10'], '1TIET': [null] } }] } }])
  const fresh = saveTeacherGrades(before, 'GV001', { ...batch, classId: 'LOP006', draft: { HS009: ['7.25', '0'] } })
  assert.deepEqual(gradeRequests(dto, '1', before, fresh)[0].body,
    { termId: 11, subjectId: 1, version: 0, entries: [{ studentId: 9, scores: { '15PHUT': ['7.25'], '1TIET': ['0'] } }] })
  assert.throws(() => saveTeacherGrades(before, 'GV001', { ...batch, subjectId: 'MH002' }), /Phân công đã thay đổi/)
})

test('điểm tối đa hai chữ số thập phân; TB học kỳ đúng bằng ngưỡng là đạt', () => {
  assert.equal(parseScore('7,25'), 7.25)
  assert.ok(Number.isNaN(parseScore('7.255')))
  const data = toTeacherData(dto, '1')
  assert.throws(() => saveGradeboard(data, { classId: 'LOP005', subjectId: 'MH001', term: '1', draft: { HS007: ['7.255', '1'] } }), /2 chữ số/)
  const pairs = [[7.8, 8.7], [9.1, 9.4], [7.5, 7.1], [7.1, 7.3], [9.8, 5.9], [7.5, 5.3], [8.5, 9.8], [5.4, 8.7], [8.2, 9]]
  const result = semesterResult({ regulations: { subjectPass: 5, semesterPass: 7.9 }, subjects: pairs.map((_, i) => ({ id: 'M' + i, active: true })),
    marks: Object.fromEntries(pairs.map((pair, i) => ['H/M' + i + '/1', pair])) }, 'H', '1')
  assert.deepEqual(result, { average: 7.9, pass: true })
})

test('học kỳ đã chốt: vẫn xem được bảng điểm theo điểm đạt lúc chốt nhưng không sửa', () => {
  const closed = { ...dto, terms: [{ ...dto.terms[0], closed: true, policy: { subjectPass: '4.00', semesterPass: '4.50' } }] }
  const data = toTeacherData(closed, '1')
  assert.deepEqual(data.regulations, { minScore: 0, maxScore: 10, subjectPass: 4, semesterPass: 4.5 })
  const scope = teacherScope(data, data.accounts[0].profileId, '1')
  assert.ok(scope.slots.length > 0)
  assert.ok(scope.slots.every(row => !row.writable))
})

test('nhiều cột điểm: đọc, tính trung bình theo hệ số và gửi lại đúng từng loại điểm', () => {
  const scoreTypes = [{ code: '15PHUT', name: 'Điểm 15 phút', columns: 2, weight: '1.00' }, { code: '1TIET', name: 'Điểm 1 tiết', columns: 1, weight: '1.50' },
    { code: 'CUOIKY', name: 'Điểm cuối kỳ', columns: 1, weight: '3.00' }]
  const many = { ...dto, policy: { ...dto.policy, maxScore: '9.00' }, terms: [{ ...dto.terms[0], scoreTypes,
    grades: [{ classId: 5, subjectId: 1, studentId: 7, scores: { '15PHUT': ['8.00', null], '1TIET': ['6.00'], CUOIKY: ['5.00'] } }] }] }
  const before = toTeacherData(many, '1')
  assert.deepEqual(before.marks['HS007/MH001/1'], [8, null, 6, 5])
  const batch = { classId: 'LOP005', subjectId: 'MH001', term: '1' }
  const after = saveTeacherGrades(before, 'GV001', { ...batch, draft: { HS007: ['8', '7', '6', '5'] } })
  assert.deepEqual(gradeRequests(many, '1', before, after)[0].body.entries, [{ studentId: 7, scores: { '15PHUT': ['8', '7'], '1TIET': ['6'], CUOIKY: ['5'] } }])
  assert.equal(teacherScope(after, 'GV001', '1').slots.find(row => row.key === 'LOP005/MH001/1').completed, 1)
  assert.throws(() => saveTeacherGrades(before, 'GV001', { ...batch, draft: { HS007: ['9,5', '7', '6', '5'] } }), /từ 0 đến 9/)
  assert.throws(() => saveTeacherGrades(before, 'GV001', { ...batch, draft: { HS007: ['8', '7'] } }), /Số cột điểm/)
})
