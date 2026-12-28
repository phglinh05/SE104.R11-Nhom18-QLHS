export const rules = Object.freeze({ minAge: 15, maxAge: 20, capacity: 40, subjectPass: 5, semesterPass: 5 })
export const currentRules = data => ({ ...rules, ...data?.regulations })

export function regulationErrors(values) {
  const errors = {}
  for (const field of ['minAge', 'maxAge', 'capacity']) {
    if (!Number.isSafeInteger(values[field]) || values[field] < 1) errors[field] = 'Nhập số nguyên dương.'
  }
  if (!errors.minAge && !errors.maxAge && values.minAge > values.maxAge) {
    errors.maxAge = 'Tuổi tối đa phải lớn hơn hoặc bằng tuổi tối thiểu.'
  }
  for (const field of ['subjectPass', 'semesterPass']) {
    if (!validScore(values[field])) errors[field] = 'Nhập điểm từ 0 đến 10.'
  }
  return errors
}

export function saveRegulations(data, values) {
  const [issue] = Object.values(regulationErrors(values))
  if (issue) throw new Error(issue)
  return { ...data, regulations: Object.fromEntries(Object.keys(rules).map(key => [key, values[key]])) }
}
export const semesters = ['1', '2']
export const gradeLevels = ['10', '11', '12']
export const storageKey = 'lhp-sis-academics-v1'

const classes = gradeLevels.flatMap(level => ['A1', 'A2'].map(section => ({ id: level + section, name: level + section, level, homeroom: '' })))
const subjects = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lí', 'Tin học'].map((name, i) => ({ id: 'MH0' + (i + 1), name, active: true }))
const teachers = ['Nguyễn Minh An', 'Trần Hồng Hà', 'Lê Thanh Lan'].map((name, i) => ({ id: 'GV0' + (i + 1), name, email: 'gv' + (i + 1) + '@example.test' }))
const year = new Date().getFullYear()
const students = ['Nguyễn Gia An', 'Trần Minh Anh', 'Lê Phương Chi', 'Phạm Bảo Khánh', 'Võ Hoàng Linh', 'Đặng Ngọc Mai',
  'Đỗ Minh Ngọc', 'Bùi An Nhiên', 'Hoàng Bảo Phúc', 'Vũ Thanh Thảo', 'Phan Minh Trí', 'Đào Hà Vy'].map((name, i) => ({
  id: 'HS' + String(i + 1).padStart(3, '0'), name, gender: i % 2 ? 'Nam' : 'Nữ',
  birth: (year - 15 - Math.floor(i / 4)) + '-03-12', address: 'TP. Hồ Chí Minh', email: 'hs' + (i + 1) + '@example.test',
  classId: i < 10 ? classes[Math.floor(i / 2)].id : '',
}))

const marks = {}
export function markKey(studentId, subjectId, term) {
  return [studentId, subjectId, term].join('/')
}
for (const [i, student] of students.entries()) {
  if (!student.classId) continue
  for (const [j, subject] of subjects.entries()) {
    marks[markKey(student.id, subject.id, '1')] = [5 + (i + j) % 6, i === 1 && j === 1 ? null : 4 + (i + j) % 7]
  }
}
// Shared starting data for an empty dev store. Saved snapshots take precedence.
const assignments = {
  [slotKey('10A1', 'MH02', '1')]: 'GV01',
  [slotKey('10A2', 'MH01', '1')]: 'GV01',
  [slotKey('10A1', 'MH01', '1')]: 'GV02',
  [slotKey('10A1', 'MH02', '2')]: 'GV01',
}
export const seed = { students, classes, teachers, subjects, marks, assignments: {}, reports: [] }
export const initialDevData = {
  ...seed,
  classes: classes.map(group => group.id === '10A1' ? { ...group, homeroom: 'GV01' } : group),
  assignments,
}

export function readAcademicData() {
  if (typeof window === 'undefined') return { data: seed }
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (raw === null) return { data: initialDevData }
    const data = JSON.parse(raw)
    const lists = ['students', 'classes', 'teachers', 'subjects', 'reports']
    if (!data || !lists.every(key => Array.isArray(data[key])) ||
      !['marks', 'assignments'].every(key => data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) ||
      (data.accounts != null && !Array.isArray(data.accounts))) return { data: seed, loadError: true }
    return { data }
  } catch {
    return { data: seed, loadError: true }
  }
}
export const displayScore = value => value == null ? '—' : value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
export const find = (list, id) => list.find(item => item.id === id)
export const normalize = value => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim()
export function slotKey(classId, subjectId, term) {
  return [classId, subjectId, term].join('/')
}
export const newId = prefix => prefix + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()

export function saveClassDefinition(data, { id, name, level }) {
  const label = name.trim()
  const existing = find(data.classes, id)
  if (!label || !gradeLevels.includes(level)) throw new Error('Nhập tên lớp và chọn khối hợp lệ.')
  if (data.classes.some(row => row.id !== id && normalize(row.name) === normalize(label))) throw new Error('Tên lớp đã tồn tại.')
  const group = { ...existing, id, name: label, level, homeroom: existing?.homeroom ?? '' }
  return { ...data, classes: existing ? data.classes.map(row => row.id === id ? group : row) : [...data.classes, group] }
}

export function assignTeacher(data, { classId, subjectId, term, teacherId }) {
  if (!find(data.classes, classId)) throw new Error('Không tìm thấy lớp.')
  if (teacherId && !find(data.teachers, teacherId)) throw new Error('Không tìm thấy giáo viên.')
  if (!subjectId) {
    if (teacherId && data.classes.some(row => row.id !== classId && row.homeroom === teacherId)) {
      throw new Error('Giáo viên đã chủ nhiệm một lớp khác.')
    }
    return { ...data, classes: data.classes.map(row => row.id === classId ? { ...row, homeroom: teacherId } : row) }
  }
  if (!find(data.subjects, subjectId)?.active || !semesters.includes(term)) throw new Error('Môn hoặc học kỳ không hợp lệ.')
  return { ...data, assignments: { ...data.assignments, [slotKey(classId, subjectId, term)]: teacherId } }
}

export function saveSubject(data, { id, name, active }) {
  const previous = find(data.subjects, id)
  const label = name.trim()
  if (!label) throw new Error('Nhập tên môn học.')
  if (data.subjects.some(row => row.id !== id && normalize(row.name) === normalize(label))) throw new Error('Tên môn đã tồn tại.')
  const subject = { ...previous, id, name: label, active }
  return { ...data, subjects: previous ? data.subjects.map(row => row.id === id ? subject : row) : [...data.subjects, subject] }
}

export function parseScore(raw) {
  const value = raw?.trim() ?? ''
  return value === '' ? null : /^\d+(?:[.,]\d{1,2})?$/.test(value) ? Number(value.replace(',', '.')) : NaN
}

export function boardStatus(marks) {
  if (!marks.some(pair => pair?.some(value => value != null))) return 'empty'
  return marks.every(pair => subjectAverage(pair) !== null) ? 'complete' : 'partial'
}

export function saveGradeboard(data, { classId, subjectId, term, draft }) {
  if (!find(data.classes, classId) || !find(data.subjects, subjectId)?.active || !semesters.includes(term)) {
    throw new Error('Lớp, môn hoặc học kỳ không hợp lệ.')
  }
  const marks = { ...data.marks }
  for (const [studentId, raw] of Object.entries(draft)) {
    if (find(data.students, studentId)?.classId !== classId) throw new Error('Thành viên lớp đã thay đổi.')
    const values = raw.map(parseScore)
    if (values.length !== 2 || values.some(value => value !== null && !validScore(value))) throw new Error('Điểm phải từ 0 đến 10, tối đa 2 chữ số thập phân.')
    marks[markKey(studentId, subjectId, term)] = values
  }
  return { ...data, marks }
}

export function subjectAverage(pair) {
  return pair?.length === 2 && pair.every(validScore) ? (pair[0] + 2 * pair[1]) / 3 : null
}

export function validScore(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10
}

export function checkGradeDraft(data, { draft, subjectId, term }, baseline) {
  const changed = Object.keys(draft).some(studentId => {
    const pair = data.marks[markKey(studentId, subjectId, term)] ?? [null, null]
    return pair.some((value, index) => value !== baseline[studentId]?.[index])
  })
  if (changed) throw new Error('Điểm đã thay đổi ở phiên khác. Hủy bản nháp rồi kiểm tra điểm mới trước khi nhập lại.')
}

export function semesterResult(data, studentId, term, policy = currentRules(data)) {
  const averages = data.subjects.filter(subject => subject.counted ?? subject.active)
    .map(subject => subjectAverage(data.marks[markKey(studentId, subject.id, term)]))
  if (!averages.length || averages.some(score => score == null)) return { average: null, pass: false }
  // Cộng theo đơn vị 1/300 (giống BUS) để điểm đúng bằng ngưỡng không bị lệch do số thực.
  const average = averages.reduce((sum, score) => sum + Math.round(score * 300), 0) / (300 * averages.length)
  return { average, pass: average >= policy.semesterPass && averages.every(score => score >= policy.subjectPass) }
}

export function studentIssue(values, students, id, currentYear = new Date().getFullYear()) {
  return validateStudent(values, students, id, currentYear)?.message ?? ''
}

export function validateStudent(values, students, id, currentYear = new Date().getFullYear(), policy = rules) {
  const age = currentYear - Number(values.birth.slice(0, 4))
  if (!values.name.trim() || !values.address.trim()) {
    return { field: !values.name.trim() ? 'name' : 'address', message: 'Nhập họ tên và địa chỉ.' }
  }
  const birthChanged = find(students, id)?.birth !== values.birth
  if (!Number.isFinite(Date.parse(values.birth)) || (birthChanged && (age < policy.minAge || age > policy.maxAge))) {
    return { field: 'birth', message: `Tuổi tiếp nhận từ ${policy.minAge} đến ${policy.maxAge}.` }
  }
  if (students.some(student => student.id !== id && normalize(student.name) === normalize(values.name) &&
    student.birth === values.birth && student.gender === values.gender)) {
    return { field: 'name', message: 'Đã có học sinh trùng họ tên, ngày sinh và giới tính.' }
  }
  return null
}

export function assignRoster(data, classId, ids) {
  if (!find(data.classes, classId)) throw new Error('Không tìm thấy lớp.')
  const selected = new Set(ids)
  if (selected.size !== ids.length) throw new Error('Danh sách có học sinh trùng lặp.')
  const existing = data.students.filter(student => student.classId === classId)
  if (existing.length + selected.size > currentRules(data).capacity) throw new Error('Vượt sĩ số tối đa của lớp.')
  for (const id of selected) {
    const student = find(data.students, id)
    if (!student || student.classId) throw new Error('Danh sách đã thay đổi. Kiểm tra lại trước khi lưu.')
  }
  return { ...data, students: data.students.map(student => selected.has(student.id) ? { ...student, classId } : student) }
}

export function reportDraft(data, { type, term, subjectId, level }, policy = currentRules(data)) {
  const subject = find(data.subjects, subjectId)
  const rows = data.classes.filter(group => !level || group.level === level).map(group => {
    const roster = data.students.filter(student => student.classId === group.id)
    const results = roster.map(student => {
      if (type === 'semester') return semesterResult(data, student.id, term, policy)
      const average = subjectAverage(data.marks[markKey(student.id, subjectId, term)])
      return { average, pass: average != null && average >= policy.subjectPass }
    })
    const pass = results.filter(result => result.pass).length
    const missing = results.filter(result => result.average == null).length
    return { id: group.id, name: group.name, size: roster.length, pass, missing,
      fail: roster.length - pass - missing, rate: roster.length ? pass / roster.length * 100 : null }
  })
  return { type, term, level, subjectId: subject?.id, subjectName: subject?.name, rows,
    thresholds: { subjectPass: policy.subjectPass, semesterPass: policy.semesterPass } }
}
