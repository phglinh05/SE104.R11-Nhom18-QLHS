import { useCallback, useEffect, useRef, useState } from 'react'
import { apiMessage, http } from '../../api/http.js'
import { gradePayload, markFromDto, markKey, scoreTypesOf, slotKey, toScoreTypes } from '../admin/academics/academicData.js'
import { feId } from '../admin/academics/serverAcademicData.js'

// Dữ liệu các màn Giáo viên lấy từ GET /api/teacher/workspace, chuyển sang đúng dạng `data` mà TeacherWorkspace đang dùng.
// Danh sách lớp thay đổi theo kỳ nên mỗi học kỳ có một `data` riêng.
const number = value => (value == null ? null : Number(value))
const termOf = (dto, term) => dto.terms.find(row => String(row.number) === term)

export function toTeacherData(dto, term) {
  const view = termOf(dto, term) ?? { classes: [], students: [], subjects: [], teaching: [], grades: [], permissions: [], reports: [] }
  const scoreTypes = toScoreTypes(view.scoreTypes)
  const classId = id => feId('class', id)
  const subjectId = id => feId('subject', id)
  const me = { id: feId('teacher', dto.teacher.id), name: dto.teacher.name, email: dto.teacher.email }
  const teachers = new Map([[me.id, me]])
  const know = (id, name) => { if (id != null && !teachers.has(feId('teacher', id))) teachers.set(feId('teacher', id), { id: feId('teacher', id), name }) }
  for (const row of view.classes) know(row.homeroomTeacherId, row.homeroomTeacher)
  for (const row of view.teaching) know(row.teacherId, row.teacher)
  return {
    closed: Boolean(view.closed),
    scoreTypes: { [term]: scoreTypes },
    closedTerms: view.closed ? [term] : [],
    regulations: { minScore: Number(dto.policy.minScore), maxScore: Number(dto.policy.maxScore), subjectPass: Number((view.policy ?? dto.policy).subjectPass), semesterPass: Number((view.policy ?? dto.policy).semesterPass) },
    classes: view.classes.map(row => ({ id: classId(row.id), name: row.name, level: row.level, active: row.active,
      homeroom: feId('teacher', row.homeroomTeacherId) })),
    students: view.students.map(row => ({ id: feId('student', row.id), name: row.name, classId: classId(row.classId) })),
    teachers: [...teachers.values()],
    // active: còn nhập điểm được; counted: có tính vào TB học kỳ (theo MONHOCKY, giống BUS)
    subjects: view.subjects.map(row => ({ id: subjectId(row.id), name: row.name, active: row.active && row.counted, counted: row.counted })),
    marks: Object.fromEntries(view.grades.map(row => [markKey(feId('student', row.studentId), subjectId(row.subjectId), term),
      markFromDto(row, scoreTypes)])),
    assignments: Object.fromEntries(view.teaching.map(row => [slotKey(classId(row.classId), subjectId(row.subjectId), term),
      feId('teacher', row.teacherId)])),
    // Quyền Admin cấp thêm ngoài phân công
    permissions: (view.permissions ?? []).map(row => ({ id: row.id, classId: classId(row.classId), subjectId: subjectId(row.subjectId), type: row.type })),
    accounts: [{ id: 'TK', role: 'TEACHER', profileId: me.id, username: dto.account.username, email: dto.account.email, locked: false }],
    reports: view.reports.map(row => ({ id: feId(row.type + 'Report', row.id), type: row.type, term, level: row.levelLabel ?? '',
      subjectId: row.subjectId == null ? undefined : subjectId(row.subjectId), subjectName: row.subjectName ?? undefined,
      createdAt: String(row.createdAt).replace(' ', 'T') + 'Z',
      thresholds: { subjectPass: Number(row.subjectPass), semesterPass: Number(row.semesterPass) },
      rows: row.rows.map(item => ({ id: classId(item.classId), name: item.className, size: item.size, pass: item.passed,
        missing: item.missing, fail: item.size - item.passed - item.missing, rate: number(item.passRate) })) })),
  }
}

// So sánh điểm trước/sau và gom thành các lệnh PATCH /classes/:id/gradebook, mỗi bảng điểm một lệnh.
export function gradeRequests(dto, term, before, after) {
  const view = termOf(dto, term)
  const boards = new Map()
  for (const [key, pair] of Object.entries(after.marks)) {
    const old = before.marks[key] ?? []
    if (JSON.stringify(old) === JSON.stringify(pair) || [...old, ...pair].every(value => value == null)) continue
    const [studentKey, subjectKey] = key.split('/')
    const student = view.students.find(row => feId('student', row.id) === studentKey)
    const subject = view.subjects.find(row => feId('subject', row.id) === subjectKey)
    if (!student || !subject) throw new Error('Dữ liệu đã thay đổi. Hãy tải lại trang.')
    const id = student.classId + '/' + subject.id
    if (!boards.has(id)) {
      const version = view.gradebooks.find(row => row.classId === student.classId && row.subjectId === subject.id)?.version ?? 0
      boards.set(id, { url: '/classes/' + student.classId + '/gradebook',
        body: { termId: view.id, subjectId: subject.id, version, entries: [] } })
    }
    boards.get(id).body.entries.push({ studentId: student.id, ...gradePayload(pair, scoreTypesOf(after, term), value => value == null ? null : String(value)) })
  }
  return [...boards.values()]
}

// `visit` đổi theo trang đang mở để mỗi lần chuyển trang đều đọc lại số liệu mới từ máy chủ.
export function useServerTeacher(enabled, visit) {
  const [state, setState] = useState({ status: 'loading' })
  const server = useRef(null)
  const latest = useRef(0)

  const apply = useCallback(promise => {
    const request = ++latest.current
    return promise.then(({ data: dto }) => {
      if (request !== latest.current) return
      server.current = dto
      setState({ status: 'ready', dto })
    }, error => {
      if (request !== latest.current) return
      // Mất quyền hoặc tài khoản bị khóa thì không giữ lại dữ liệu cũ trên màn hình.
      server.current = null
      setState({ status: 'error', error: apiMessage(error) })
    })
  }, [])
  const load = useCallback(() => apply(http.get('/teacher/workspace')), [apply])

  useEffect(() => {
    if (enabled) void apply(http.get('/teacher/workspace'))
  }, [enabled, visit, apply])

  // Lưu xong mới báo thành công. Lỗi thì tải lại dữ liệu mới và giữ bản nháp trên lưới điểm.
  async function save(term, update) {
    const dto = server.current
    if (!dto) throw new Error('Chưa tải được dữ liệu từ máy chủ.')
    const before = toTeacherData(dto, term)
    const requests = gradeRequests(dto, term, before, update(before))
    try {
      for (const { url, body } of requests) await http.patch(url, body)
    } catch (error) {
      await load()
      throw new Error(error.response?.data?.error?.code === 'FORBIDDEN'
        ? 'Phân công đã thay đổi. Bạn không còn quyền lưu bảng điểm này.' : apiMessage(error), { cause: error })
    }
    await load()
  }

  const currentTerm = state.dto?.terms.find(row => row.id === state.dto.currentTermId)
  return { ...state, currentTerm: currentTerm ? String(currentTerm.number) : '1', reload: load, save }
}
