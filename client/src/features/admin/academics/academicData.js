export const defaultScoreTypes = Object.freeze([
  { code: '15PHUT', name: 'Điểm 15 phút', columns: 1, weight: 1 },
  { code: '1TIET', name: 'Điểm 1 tiết', columns: 1, weight: 2 },
  { code: 'CUOIKY', name: 'Điểm cuối kỳ', columns: 0, weight: 3 },
])
export const rules = Object.freeze({ minAge: 15, maxAge: 20, capacity: 40, minScore: 0, maxScore: 10, subjectPass: 5, semesterPass: 5, scoreTypes: defaultScoreTypes })
// Có `term` thì lấy điểm đạt của học kỳ đó: kỳ đã chốt giữ điểm đạt tại lúc chốt.
export const currentRules = (data, term) => ({ ...rules, ...data?.regulations, ...data?.termRules?.[term] })
export const isClosedTerm = (data, term) => Boolean(data?.closedTerms?.includes(String(term)))
const closedTermError = 'Học kỳ đã chốt nên không sửa được. Mở lại học kỳ ở trang Xét lên lớp.'

// Loại điểm (số cột, hệ số) của một học kỳ: kỳ đã chốt giữ như lúc chốt, kỳ đang mở theo quy định hiện hành.
export const scoreTypesOf = (data, term) => data?.scoreTypes?.[term] ?? currentRules(data).scoreTypes
export const toScoreTypes = list => (list ?? defaultScoreTypes).map(row => ({ ...row, weight: Number(row.weight) }))
// Điểm một môn của học sinh là một mảng ô điểm, xếp theo đúng thứ tự các cột này.
export const scoreColumns = types => types.flatMap(({ code, name, columns, weight }) =>
  Array.from({ length: columns }, (_, index) => ({ code, weight, label: columns > 1 ? name + ' (' + (index + 1) + ')' : name })))
export const markFromDto = (row, types) => types.flatMap(({ code, columns }) =>
  Array.from({ length: columns }, (_, index) => { const value = row.scores?.[code]?.[index]; return value == null ? null : Number(value) }))
export function gradePayload(mark, types, text) {
  let start = 0
  return { scores: Object.fromEntries(types.filter(row => row.columns).map(({ code, columns }) => {
    const cells = Array.from({ length: columns }, (_, index) => text(mark?.[start + index] ?? null))
    start += columns
    return [code, cells]
  })) }
}
export function averageFormula(types) {
  const used = types.filter(row => row.columns)
  const parts = used.map(({ name, columns, weight }) => (columns > 1 ? `Tổng ${columns} cột ${name}` : name) + (weight === 1 ? '' : ' × ' + displayScore(weight)))
  return 'TB môn = (' + parts.join(' + ') + ') / ' + displayScore(used.reduce((sum, { columns, weight }) => sum + columns * weight, 0)) + '.'
}

// Điểm trung bình làm tròn 2 chữ số (giống BUS). Xét đạt theo đúng số đang hiển thị.
export const roundScore = value => Math.round(value * 100 + 1e-7) / 100
export const reaches = (average, threshold) => average != null && roundScore(average) >= threshold

export function regulationErrors(values) {
  const errors = {}
  for (const field of ['minAge', 'maxAge', 'capacity']) {
    if (!Number.isSafeInteger(values[field]) || values[field] < 1) errors[field] = 'Nhập số nguyên dương.'
  }
  if (!errors.minAge && !errors.maxAge && values.minAge > values.maxAge) {
    errors.maxAge = 'Tuổi tối đa phải lớn hơn hoặc bằng tuổi tối thiểu.'
  }
  for (const field of ['minScore', 'maxScore', 'subjectPass', 'semesterPass']) {
    if (!validScore(values[field]) || !twoDecimals(values[field])) errors[field] = 'Nhập điểm từ 0 đến 10, tối đa 2 chữ số thập phân.'
  }
  if (!errors.minScore && !errors.maxScore) {
    if (values.minScore >= values.maxScore) errors.maxScore = 'Điểm tối đa phải lớn hơn điểm tối thiểu.'
    else for (const field of ['subjectPass', 'semesterPass']) {
      if (!errors[field] && !inRange(values[field], values)) errors[field] = 'Điểm đạt phải nằm trong khoảng điểm tối thiểu và tối đa.'
    }
  }
  for (const { code, columns, weight } of values.scoreTypes) {
    if (!Number.isInteger(columns) || columns < 0 || columns > 10) errors['columns-' + code] = 'Nhập số cột từ 0 đến 10.'
    if (!(weight > 0 && weight <= 10) || !twoDecimals(weight)) errors['weight-' + code] = 'Nhập hệ số lớn hơn 0, không quá 10, tối đa 2 chữ số thập phân.'
  }
  if (values.scoreTypes.every(row => row.columns === 0)) errors['columns-' + values.scoreTypes[0].code] = 'Phải có ít nhất một cột điểm.'
  return errors
}

const twoDecimals = value => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7
export const inRange = (value, { minScore, maxScore }) => validScore(value) && value >= minScore && value <= maxScore

// Dữ liệu demo tự xếp lại ô điểm khi số cột đổi. Với dữ liệu thật thì máy chủ làm việc này.
function rearrange(marks, from, to) {
  return Object.fromEntries(Object.entries(marks).map(([key, mark]) => {
    const { scores } = gradePayload(mark, from, value => value)
    if (from.some(({ code }) => scores[code]?.slice(to.find(row => row.code === code).columns).some(value => value != null))) {
      throw new Error('Cột điểm đã có điểm nên không giảm được số cột.')
    }
    return [key, markFromDto({ scores }, to)]
  }))
}

export const classesOver = (data, capacity) =>
  data.classes.filter(group => data.students.filter(row => row.classId === group.id).length > capacity)

export function saveRegulations(data, values) {
  const [issue] = Object.values(regulationErrors(values))
  if (issue) throw new Error(issue)
  const crowded = values.capacity < currentRules(data).capacity ? classesOver(data, values.capacity) : []
  if (crowded.length) throw new Error('Sĩ số tối đa mới nhỏ hơn sĩ số hiện có của lớp ' + crowded.map(group => group.name).join(', ') + '.')
  const next = { ...data, regulations: Object.fromEntries(Object.keys(rules).map(key => [key, values[key]])) }
  const previous = currentRules(data).scoreTypes
  if (data.scoreTypes || previous.every((row, index) => row.columns === values.scoreTypes[index].columns)) return next
  return { ...next, marks: rearrange(data.marks, previous, values.scoreTypes) }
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
export const displayScore = (value, empty = '—') => value == null ? empty : roundScore(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
export const find = (list, id) => list.find(item => item.id === id)
export const normalize = value => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim()
export function slotKey(classId, subjectId, term) {
  return [classId, subjectId, term].join('/')
}
export const newId = prefix => prefix + '-' + crypto.randomUUID().slice(0, 8).toUpperCase()

// Lớp của học sinh trong một học kỳ (sau khi chuyển lớp, hai học kỳ có thể khác lớp).
export const classIn = (student, term) => (student.termClasses ? student.termClasses[term] ?? '' : student.classId)
export const countedIn = (subject, term) => subject.countedTerms?.includes(String(term)) ?? subject.counted ?? subject.active
// Đã hoàn thành lớp 12 ở năm trước (đã hoặc chưa xác nhận tốt nghiệp) và không học năm đang xem.
export const hasFinished = student => !student.classId && !student.left && (Boolean(student.graduated) || student.previous?.outcome === 'completed')
// Học sinh có kết quả năm trước chỉ được xếp vào khối theo kết quả xét lên lớp.
export const fitsLevel = (student, level) => !student.left && !student.graduated && (!student.previous || student.previous.nextLevel === level)

export function saveClassDefinition(data, { id, name, level }) {
  const label = name.trim()
  const existing = find(data.classes, id)
  if (!label || !gradeLevels.includes(level)) throw new Error('Nhập tên lớp và chọn khối hợp lệ.')
  if (!label.startsWith(level) || /^\d/.test(label.slice(level.length))) throw new Error('Tên lớp phải bắt đầu bằng ' + level + ', ví dụ ' + level + 'A1.')
  if (existing && existing.level !== level && data.students.some(row => row.classId === id)) throw new Error('Lớp đã có học sinh thì không đổi khối được.')
  if (data.classes.some(row => row.id !== id && normalize(row.name) === normalize(label))) throw new Error('Tên lớp đã tồn tại.')
  const group = { ...existing, id, name: label, level, homeroom: existing?.homeroom ?? '' }
  return { ...data, classes: existing ? data.classes.map(row => row.id === id ? group : row) : [...data.classes, group] }
}

const without = (record, matches) => Object.fromEntries(Object.entries(record).filter(([key]) => !matches(key.split('/'))))

export function removeClass(data, id) {
  if (data.students.some(row => row.classId === id || Object.values(row.termClasses ?? {}).includes(id))) {
    throw new Error('Lớp còn học sinh nên không xóa được. Hãy chuyển học sinh sang lớp khác trước.')
  }
  return { ...data, classes: data.classes.filter(row => row.id !== id),
    assignments: without(data.assignments, ([classId]) => classId === id) }
}

export function removeSubject(data, id) {
  if (Object.entries(data.marks).some(([key, pair]) => key.split('/')[1] === id && pair.some(value => value != null)) ||
    data.reports.some(row => row.subjectId === id)) {
    throw new Error('Môn đã có điểm hoặc báo cáo nên không xóa được. Hãy bấm Ngừng áp dụng.')
  }
  return { ...data, subjects: data.subjects.filter(row => row.id !== id),
    assignments: without(data.assignments, ([, subjectId]) => subjectId === id) }
}

export const hasMarks = (data, studentId) =>
  Object.entries(data.marks).some(([key, pair]) => key.startsWith(studentId + '/') && pair.some(value => value != null))

export const leaveReasons = ['Nghỉ học', 'Chuyển trường', 'Buộc thôi học']

// leave = null: đi học lại, trở về lớp trước khi nghỉ.
export function setStudentLeave(data, id, leave, today = new Date().toLocaleDateString('sv-SE')) {
  const student = find(data.students, id)
  if (!student) throw new Error('Không tìm thấy học sinh.')
  if (leave && student.graduated) throw new Error('Học sinh đã được xác nhận tốt nghiệp.')
  if (leave && (!leave.date || leave.date > today)) throw new Error('Ngày nghỉ không được để trống hoặc sau hôm nay.')
  const next = leave ? { left: { ...leave, classId: student.classId }, classId: '' } : { left: null, classId: student.left?.classId ?? '' }
  return { ...data, students: data.students.map(row => row.id === id ? { ...row, ...next } : row),
    accounts: leave ? data.accounts?.map(row => row.role === 'STUDENT' && row.profileId === id ? { ...row, locked: true } : row) : data.accounts }
}

export function transferStudent(data, studentId, classId) {
  const student = find(data.students, studentId)
  const from = find(data.classes, student?.classId)
  const target = find(data.classes, classId)
  if (!from || !target || from === target) throw new Error('Chọn lớp mới cho học sinh.')
  if (from.level !== target.level && hasMarks(data, studentId)) throw new Error('Học sinh đã có điểm nên chỉ chuyển được sang lớp cùng khối.')
  if (data.students.filter(row => row.classId === classId).length >= currentRules(data).capacity) throw new Error('Lớp ' + target.name + ' đã đủ sĩ số.')
  return { ...data, students: data.students.map(row => row.id === studentId ? { ...row, classId, termClasses: undefined } : row) }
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
  if (isClosedTerm(data, term)) throw new Error(closedTermError)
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

export function boardStatus(marks, types = defaultScoreTypes) {
  if (!marks.some(pair => pair?.some(value => value != null))) return 'empty'
  return marks.every(pair => subjectAverage(pair, types) !== null) ? 'complete' : 'partial'
}

export function saveGradeboard(data, { classId, subjectId, term, draft }) {
  if (!find(data.classes, classId) || !find(data.subjects, subjectId)?.active || !semesters.includes(term)) {
    throw new Error('Lớp, môn hoặc học kỳ không hợp lệ.')
  }
  if (isClosedTerm(data, term)) throw new Error(closedTermError)
  const marks = { ...data.marks }
  const policy = currentRules(data)
  const { length } = scoreColumns(scoreTypesOf(data, term))
  for (const [studentId, raw] of Object.entries(draft)) {
    const student = find(data.students, studentId)
    if (!student || classIn(student, term) !== classId) throw new Error('Thành viên lớp đã thay đổi.')
    const values = raw.map(parseScore)
    if (values.length !== length) throw new Error('Số cột điểm đã thay đổi. Hãy tải lại trang.')
    if (values.some(value => value !== null && !inRange(value, policy))) throw new Error('Điểm phải ' + rangeText(policy) + ', tối đa 2 chữ số thập phân.')
    marks[markKey(studentId, subjectId, term)] = values
  }
  return { ...data, marks }
}

export const rangeText = ({ minScore, maxScore }) => 'từ ' + displayScore(minScore) + ' đến ' + displayScore(maxScore)

// Tính bằng số nguyên (điểm × 100, hệ số × 100) rồi mới chia để không lệch do số thực, giống BUS.
function weighted(mark, types) {
  const columns = scoreColumns(types)
  if (!mark || !columns.length || mark.length !== columns.length || !mark.every(validScore)) return null
  return columns.reduce((sum, { weight }, index) => sum + Math.round(mark[index] * 100) * Math.round(weight * 100), 0)
}
const weightTotal = types => types.reduce((sum, { columns, weight }) => sum + columns * Math.round(weight * 100), 0) * 100

// TB môn = tổng (điểm × hệ số) / tổng hệ số của mọi cột. Còn cột trống thì chưa có TB.
export function subjectAverage(mark, types = defaultScoreTypes) {
  const total = weighted(mark, types)
  return total === null ? null : total / weightTotal(types)
}

export function validScore(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10
}

export function checkGradeDraft(data, { draft, subjectId, term }, baseline) {
  const changed = Object.keys(draft).some(studentId => {
    const pair = data.marks[markKey(studentId, subjectId, term)] ?? scoreColumns(scoreTypesOf(data, term)).map(() => null)
    return pair.some((value, index) => value !== baseline[studentId]?.[index])
  })
  if (changed) throw new Error('Điểm đã thay đổi ở phiên khác. Hủy bản nháp rồi kiểm tra điểm mới trước khi nhập lại.')
}

export function semesterResult(data, studentId, term, policy = currentRules(data, term)) {
  const types = scoreTypesOf(data, term)
  const totals = data.subjects.filter(subject => countedIn(subject, term))
    .map(subject => weighted(data.marks[markKey(studentId, subject.id, term)], types))
  if (!totals.length || totals.includes(null)) return { average: null, pass: false }
  const unit = weightTotal(types)
  const average = totals.reduce((sum, total) => sum + total, 0) / (unit * totals.length)
  return { average, pass: reaches(average, policy.semesterPass) && totals.every(total => reaches(total / unit, policy.subjectPass)) }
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
    student.birth === values.birth)) {
    return { field: 'name', message: 'Đã có học sinh trùng họ tên và ngày sinh.' }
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
    if (student.left) throw new Error(student.name + ' đã ' + student.left.reason.toLowerCase() + '.')
    if (!fitsLevel(student, find(data.classes, classId).level)) throw new Error('Khối của lớp không đúng với kết quả xét lên lớp của ' + student.name + '.')
  }
  return { ...data, students: data.students.map(student => selected.has(student.id) ? { ...student, classId, termClasses: undefined } : student) }
}

export function reportDraft(data, { type, term, subjectId, level }, policy = currentRules(data, term)) {
  const subject = find(data.subjects, subjectId)
  const rows = data.classes.filter(group => !level || group.level === level).map(group => {
    const roster = data.students.filter(student => classIn(student, term) === group.id)
    const results = roster.map(student => {
      if (type === 'semester') return semesterResult(data, student.id, term, policy)
      const average = subjectAverage(data.marks[markKey(student.id, subjectId, term)], scoreTypesOf(data, term))
      return { average, pass: reaches(average, policy.subjectPass) }
    })
    const pass = results.filter(result => result.pass).length
    const missing = results.filter(result => result.average == null).length
    return { id: group.id, name: group.name, size: roster.length, pass, missing,
      fail: roster.length - pass - missing, rate: roster.length ? pass / roster.length * 100 : null }
  })
  return { type, term, level, subjectId: subject?.id, subjectName: subject?.name, rows,
    thresholds: { subjectPass: policy.subjectPass, semesterPass: policy.semesterPass } }
}
