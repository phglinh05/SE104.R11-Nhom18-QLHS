import { http } from '../../../api/http.js'
import { gradePayload, markFromDto, markKey, scoreTypesOf, slotKey, toScoreTypes } from './academicData.js'

// Chuyển dữ liệu máy chủ (GET /api/admin/snapshot) sang đúng dạng `data` mà các màn Admin đang dùng,
// và chuyển thay đổi trên `data` thành các lệnh gọi API. Nhờ vậy giao diện giữ nguyên.

const prefixes = { student: 'HS', teacher: 'GV', class: 'LOP', subject: 'MH', account: 'TK', subjectReport: 'BCM', semesterReport: 'BCK' }
// Bản ghi vừa tạo giữ mã tạm của giao diện trong phiên làm việc để đường dẫn đang mở vẫn đúng.
const aliases = new Map()

const key = (kind, serverId) => kind + ':' + serverId
export function feId(kind, serverId) {
  if (serverId == null) return ''
  return aliases.get(key(kind, serverId)) ?? prefixes[kind] + String(serverId).padStart(3, '0')
}

export function serverIdOf(kind, value, list, created) {
  if (!value) return null
  if (created?.has(value)) return created.get(value)
  const row = list.find(item => feId(kind, item.id) === value)
  if (!row) throw new Error('Dữ liệu đã thay đổi. Hãy tải lại trang.')
  return row.id
}

const number = value => (value == null ? null : Number(value))
const termNumber = (dto, termId) => String(dto.terms.find(term => term.id === termId)?.number ?? '')
const termIdOf = (dto, number) => {
  const term = dto.terms.find(row => String(row.number) === String(number))
  if (!term) throw new Error('Năm học hiện tại chưa có học kỳ ' + number + '.')
  return term.id
}

// Chủ nhiệm áp dụng cả năm; học kỳ hiện tại đã chốt thì ghi theo học kỳ còn mở.
const homeroomTerm = dto => {
  const open = dto.terms.filter(row => !row.closed)
  return (open.find(row => row.id === dto.currentTermId) ?? open[0] ?? dto.terms[0])?.id
}

function studentClass(dto, student) {
  const enrollments = student.enrollments ?? {}
  const classId = enrollments[dto.currentTermId] ?? Object.values(enrollments)[0]
  return classId == null ? '' : feId('class', classId)
}

const termClasses = (dto, student) => Object.fromEntries(Object.entries(student.enrollments ?? {})
  .map(([termId, classId]) => [termNumber(dto, Number(termId)), feId('class', classId)]))

export function toAcademicData(dto) {
  const classOf = id => feId('class', id)
  const marks = {}
  const scoreTypes = Object.fromEntries(dto.terms.map(term => [String(term.number), toScoreTypes(term.scoreTypes)]))
  for (const row of dto.grades) {
    marks[markKey(feId('student', row.studentId), feId('subject', row.subjectId), termNumber(dto, row.termId))] =
      markFromDto(row, scoreTypes[termNumber(dto, row.termId)])
  }
  const assignments = {}
  for (const row of dto.teaching) {
    if (row.teacherId != null) {
      assignments[slotKey(classOf(row.classId), feId('subject', row.subjectId), termNumber(dto, row.termId))] = feId('teacher', row.teacherId)
    }
  }
  return {
    regulations: { minAge: dto.policy.minAge, maxAge: dto.policy.maxAge, capacity: dto.policy.capacity,
      minScore: number(dto.policy.minScore), maxScore: number(dto.policy.maxScore),
      subjectPass: number(dto.policy.subjectPass), semesterPass: number(dto.policy.semesterPass), scoreTypes: toScoreTypes(dto.policy.scoreTypes) },
    scoreTypes,
    closedTerms: dto.terms.filter(row => row.closed).map(row => String(row.number)),
    termRules: Object.fromEntries(dto.terms.filter(row => row.closed)
      .map(row => [String(row.number), { subjectPass: number(row.subjectPass), semesterPass: number(row.semesterPass) }])),
    classes: dto.classes.map(row => ({ id: classOf(row.id), name: row.name, level: row.level,
      homeroom: feId('teacher', row.homeroomTeacherId), active: row.active })),
    students: dto.students.map(row => ({ id: feId('student', row.id), name: row.name, gender: row.gender, birth: row.birth,
      address: row.address, email: row.email, classId: row.left ? '' : studentClass(dto, row),
      left: row.left ? { date: row.left.date, reason: row.left.reason, note: row.left.note ?? '', classId: classOf(row.left.classId) } : null,
      graduated: row.graduated ?? null, repeats: row.repeats ?? 0,
      termClasses: termClasses(dto, row), previous: row.previous ?? null })),
    teachers: dto.teachers.map(row => ({ id: feId('teacher', row.id), name: row.name, email: row.email, active: row.active })),
    subjects: dto.subjects.map(row => ({ id: feId('subject', row.id), name: row.name, active: row.active,
      countedTerms: row.offeredTerms?.map(termId => termNumber(dto, termId)) })),
    marks,
    assignments,
    permissions: (dto.permissions ?? []).map(row => ({ id: row.id, teacherId: feId('teacher', row.teacherId), classId: classOf(row.classId),
      subjectId: feId('subject', row.subjectId), term: termNumber(dto, row.termId), type: row.type })),
    accounts: dto.accounts.map(row => ({ id: feId('account', row.id), username: row.username, role: row.role,
      profileId: row.role === 'TEACHER' ? feId('teacher', row.teacherId) : row.role === 'STUDENT' ? feId('student', row.studentId) : '',
      name: row.adminName ?? '', email: row.email, locked: row.locked })),
    reports: dto.reports.map(row => ({ id: feId(row.type + 'Report', row.id), type: row.type, term: String(row.termNumber),
      level: row.levelLabel ?? '', subjectId: row.subjectId == null ? undefined : feId('subject', row.subjectId),
      subjectName: row.subjectName ?? undefined, createdAt: String(row.createdAt).replace(' ', 'T') + 'Z',
      thresholds: { subjectPass: number(row.subjectPass), semesterPass: number(row.semesterPass) },
      rows: row.rows.map(item => ({ id: feId('class', item.classId), name: item.className, size: item.size, pass: item.passed,
        missing: item.missing, fail: item.size - item.passed - item.missing, rate: number(item.passRate) })) })),
  }
}

const same = (a, b, fields) => fields.every(field => (a?.[field] ?? null) === (b?.[field] ?? null))
const scoreText = value => (value == null ? null : String(Math.round(value * 100) / 100))

function remember(kind, temporaryId, serverId, created) {
  created.set(temporaryId, serverId)
  aliases.set(key(kind, serverId), temporaryId)
}

// Gửi lần lượt các thay đổi giữa `before` và `after` lên máy chủ.
export async function pushChanges(before, after, dto) {
  const created = new Map()
  const known = (list, id) => list.some(row => row.id === id)

  const rules = after.regulations
  const typeInput = list => (list ?? []).map(({ code, columns, weight }) => ({ code, columns, weight: scoreText(weight) }))
  if (rules && (!same(before.regulations, rules, ['minAge', 'maxAge', 'capacity', 'minScore', 'maxScore', 'subjectPass', 'semesterPass']) ||
    JSON.stringify(typeInput(before.regulations?.scoreTypes)) !== JSON.stringify(typeInput(rules.scoreTypes)))) {
    await http.put('/regulations', { ...rules, minScore: scoreText(rules.minScore), maxScore: scoreText(rules.maxScore),
      subjectPass: scoreText(rules.subjectPass), semesterPass: scoreText(rules.semesterPass),
      scoreTypes: typeInput(rules.scoreTypes), version: dto.policy.version })
  }

  for (const subject of after.subjects) {
    const previous = before.subjects.find(row => row.id === subject.id)
    if (!previous) {
      const { data } = await http.post('/subjects', { name: subject.name })
      remember('subject', subject.id, data.MaMonHoc, created)
      if (subject.active === false) await http.patch('/subjects/' + data.MaMonHoc, { name: subject.name, active: false, version: data.PhienBan })
    } else if (!same(previous, subject, ['name', 'active'])) {
      const server = dto.subjects.find(row => feId('subject', row.id) === subject.id)
      await http.patch('/subjects/' + server.id, { name: subject.name, active: subject.active !== false, version: server.version })
    }
  }

  for (const teacher of after.teachers) {
    const previous = before.teachers.find(row => row.id === teacher.id)
    if (!previous) {
      const { data } = await http.post('/teachers', { name: teacher.name, email: teacher.email })
      remember('teacher', teacher.id, data.MaGiaoVien, created)
    } else if (!same(previous, teacher, ['name', 'email', 'active'])) {
      const server = dto.teachers.find(row => feId('teacher', row.id) === teacher.id)
      await http.patch('/teachers/' + server.id, { name: teacher.name, email: teacher.email, active: teacher.active !== false, version: server.version })
    }
  }

  const levelId = name => {
    const level = dto.levels.find(row => row.name === name)
    if (!level) throw new Error('Khối ' + name + ' chưa có trong cơ sở dữ liệu.')
    return level.id
  }
  for (const group of after.classes) {
    const previous = before.classes.find(row => row.id === group.id)
    if (!previous) {
      const { data } = await http.post('/classes', { name: group.name, levelId: levelId(group.level), yearId: dto.year.id })
      remember('class', group.id, data.MaLop, created)
    } else if (!same(previous, group, ['name', 'level', 'active'])) {
      const server = dto.classes.find(row => feId('class', row.id) === group.id)
      await http.patch('/classes/' + server.id, { name: group.name, levelId: levelId(group.level), active: group.active !== false, version: server.version })
    }
  }

  const roster = new Map()
  const leaving = new Set()
  for (const student of after.students) {
    const previous = before.students.find(row => row.id === student.id)
    const profile = { name: student.name, gender: student.gender, birth: student.birth, address: student.address, email: student.email }
    if (!previous) {
      const { data } = await http.post('/students', profile)
      remember('student', student.id, data.MaHocSinh, created)
    } else if (!same(previous, student, ['name', 'gender', 'birth', 'address', 'email'])) {
      const server = dto.students.find(row => feId('student', row.id) === student.id)
      await http.patch('/students/' + server.id, { ...profile, version: server.version })
    }
    if (previous && Boolean(previous.left) !== Boolean(student.left)) {
      const server = dto.students.find(row => feId('student', row.id) === student.id)
      await http.put('/students/' + server.id + '/leave', { version: server.version,
        leave: student.left ? { date: student.left.date, reason: student.left.reason, note: student.left.note || null } : null })
      if (student.left) leaving.add(student.id)
      continue
    }
    if ((previous?.classId ?? '') !== (student.classId ?? '')) {
      if (previous?.classId) {
        await http.post('/students/' + serverIdOf('student', student.id, dto.students, created) + '/transfer', {
          classId: serverIdOf('class', student.classId, dto.classes, created) })
        continue
      }
      const list = roster.get(student.classId) ?? []
      list.push(serverIdOf('student', student.id, dto.students, created))
      roster.set(student.classId, list)
    }
  }
  for (const [classId, studentIds] of roster) {
    await http.post('/classes/' + serverIdOf('class', classId, dto.classes, created) + '/roster', { studentIds })
  }

  for (const group of after.classes) {
    const previous = before.classes.find(row => row.id === group.id)
    if ((previous?.homeroom ?? '') === (group.homeroom ?? '')) continue
    await http.put('/classes/' + serverIdOf('class', group.id, dto.classes, created) + '/homeroom', {
      termId: homeroomTerm(dto),
      teacherId: group.homeroom ? serverIdOf('teacher', group.homeroom, dto.teachers, created) : null })
  }

  const slots = new Set([...Object.keys(before.assignments), ...Object.keys(after.assignments)])
  for (const slot of slots) {
    if ((before.assignments[slot] ?? '') === (after.assignments[slot] ?? '')) continue
    const [classId, subjectId, term] = slot.split('/')
    if (!known(after.classes, classId) || !known(after.subjects, subjectId)) continue
    await http.put('/classes/' + serverIdOf('class', classId, dto.classes, created) + '/teaching-assignment', {
      termId: termIdOf(dto, term), subjectId: serverIdOf('subject', subjectId, dto.subjects, created),
      teacherId: after.assignments[slot] ? serverIdOf('teacher', after.assignments[slot], dto.teachers, created) : null })
  }

  const boards = new Map()
  for (const mark of new Set([...Object.keys(before.marks), ...Object.keys(after.marks)])) {
    const old = before.marks[mark] ?? []
    const next = after.marks[mark] ?? []
    if (JSON.stringify(old) === JSON.stringify(next) || [...old, ...next].every(value => value == null)) continue
    const [studentKey, subjectKey, term] = mark.split('/')
    const termId = termIdOf(dto, term)
    const studentId = serverIdOf('student', studentKey, dto.students, created)
    const classId = dto.students.find(row => row.id === studentId)?.enrollments?.[termId]
    if (!classId) throw new Error('Học sinh chưa được xếp lớp trong học kỳ ' + term + '.')
    const subjectId = serverIdOf('subject', subjectKey, dto.subjects, created)
    const board = [classId, termId, subjectId].join('/')
    const entries = boards.get(board) ?? []
    entries.push({ studentId, ...gradePayload(next, scoreTypesOf(after, term), scoreText) })
    boards.set(board, entries)
  }
  for (const [board, entries] of boards) {
    const [classId, termId, subjectId] = board.split('/').map(Number)
    const version = dto.gradebooks.find(row => row.classId === classId && row.termId === termId && row.subjectId === subjectId)?.version ?? 0
    await http.patch('/classes/' + classId + '/gradebook', { termId, subjectId, version, entries })
  }

  const accounts = after.accounts ?? []
  for (const account of accounts) {
    const previous = (before.accounts ?? []).find(row => row.id === account.id)
    if (!previous) {
      const payload = { username: account.username, role: account.role }
      if (account.role === 'TEACHER') payload.teacherId = serverIdOf('teacher', account.profileId, dto.teachers, created)
      if (account.role === 'STUDENT') payload.studentId = serverIdOf('student', account.profileId, dto.students, created)
      if (account.role === 'ADMIN') Object.assign(payload, { name: account.name, email: account.email })
      const { data } = await http.post('/accounts', payload)
      remember('account', account.id, data.MaTaiKhoan, created)
      continue
    }
    const server = dto.accounts.find(row => feId('account', row.id) === account.id)
    let version = server.version
    if (!same(previous, account, ['username', 'name', 'email']) && (previous.role === account.role && previous.profileId === account.profileId)) {
      const { data } = await http.patch('/accounts/' + server.id, { username: account.username, name: account.name, email: account.email, version })
      version = data.PhienBan
    } else if (previous.role !== account.role || previous.profileId !== account.profileId) {
      throw new Error('Không đổi được vai trò hoặc hồ sơ liên kết của tài khoản đã tạo. Hãy tạo tài khoản mới.')
    }
    // Tài khoản của học sinh vừa cho nghỉ đã được máy chủ khóa cùng lúc.
    if (previous.locked !== account.locked && !leaving.has(account.profileId)) await http.put('/accounts/' + server.id + '/status', { locked: account.locked, version })
  }

  for (const report of after.reports) {
    if (known(before.reports, report.id)) continue
    const { data } = await http.post('/reports', { type: report.type, termId: termIdOf(dto, report.term),
      subjectId: report.type === 'subject' ? serverIdOf('subject', report.subjectId, dto.subjects, created) : undefined,
      level: report.level || undefined, key: report.id.replace(/[^A-Za-z0-9_-]/gu, '').slice(0, 64) || 'report' })
    remember(report.type + 'Report', report.id, data.id, created)
  }

  for (const [kind, path] of [['class', 'classes'], ['subject', 'subjects']]) {
    for (const row of before[path].filter(item => !known(after[path], item.id))) {
      const server = dto[path].find(item => feId(kind, item.id) === row.id)
      await http.delete('/' + path + '/' + server.id, { params: { version: server.version } })
    }
  }
}

export async function fetchSnapshot(yearId) {
  const { data } = await http.get('/admin/snapshot', { params: yearId ? { yearId } : {} })
  return data
}
