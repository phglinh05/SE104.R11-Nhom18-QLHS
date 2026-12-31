import { useEffect, useState } from 'react'
import { apiMessage, http } from '../../api/http.js'
import { markFromDto, scoreColumns, toScoreTypes } from '../admin/academics/academicData.js'
import { feId } from '../admin/academics/serverAcademicData.js'

// Dữ liệu các màn Học sinh lấy từ GET /api/dashboard, chuyển sang đúng dạng `view` mà StudentWorkspace đang dùng.
const statuses = { passed: 'pass', failed: 'fail', missing: 'missing' }
const semesters = ['1', '2']

const yearsOf = dto => [...new Set(dto.terms.map(row => row.yearStart))]

export function toStudentView(dto, semester, year = dto.terms.find(row => row.termId === dto.termId)?.yearStart) {
  const current = dto.terms.find(row => row.termId === dto.termId)
  const types = toScoreTypes(dto.results?.term?.scoreTypes)
  const results = (dto.results?.subjects ?? []).map(row => ({
    id: feId('subject', row.id), name: row.name, scores: markFromDto(row, types),
    average: row.average, status: statuses[row.status],
  }))
  const counts = dto.results?.counts ?? { passed: 0, failed: 0, missing: 0 }
  const group = dto.class
  const now = dto.currentClass
  return {
    term: semester ?? String(current?.number ?? '1'),
    student: { ...dto.student, id: feId('student', dto.student.id) },
    group: group && { id: feId('class', group.id), name: group.name, level: group.level, size: group.size,
      homeroom: group.homeroom ?? undefined },
    current: now && { name: now.name, level: now.level, homeroom: now.homeroom ?? undefined },
    year, years: yearsOf(dto), yearResult: dto.yearResult ?? null,
    account: dto.account && { ...dto.account, role: 'STUDENT', locked: false },
    scoreColumns: scoreColumns(types),
    closed: Boolean(dto.results?.term?.closed),
    results,
    counts: { pass: counts.passed, fail: counts.failed, missing: counts.missing },
    teaching: (group?.teachers ?? []).map(row => ({ id: feId('subject', row.subjectId), subject: row.subject, teacher: row.teacher })),
    termProgress: semesters.map(term => {
      const row = dto.termProgress.find(item => String(item.number) === term)
      return { term, placed: Boolean(row), total: row?.total ?? 0, entered: Boolean(row?.entered), complete: row?.complete ?? 0 }
    }),
    semester: { average: dto.results?.semester.average ?? null, pass: dto.results?.semester.status === 'passed' },
  }
}

// Chọn kỳ cần tải theo năm học (năm bắt đầu) và học kỳ '1' | '2'. Bỏ trống thì lấy kỳ máy chủ chọn sẵn.
// placed = false: học sinh chưa được xếp lớp ở học kỳ đó, khi ấy tải kỳ khác cùng năm để có tiến độ và kết quả cả năm.
export function chooseTerm(dto, semester, year) {
  const shown = dto.terms.find(row => row.termId === dto.termId)
  const viewed = yearsOf(dto).includes(year) ? year : shown?.yearStart
  const terms = dto.terms.filter(row => row.yearStart === viewed)
  const fallback = terms.find(row => row.termId === dto.termId) ?? terms[0]
  const wanted = semester ? terms.find(row => String(row.number) === semester) : fallback
  return { year: viewed, termId: (wanted ?? fallback)?.termId ?? null, placed: Boolean(wanted) }
}

export async function fetchStudentView(semester, year) {
  let { data } = await http.get('/dashboard')
  const choice = chooseTerm(data, semester, year)
  if (choice.termId !== data.termId) data = (await http.get('/dashboard', { params: { termId: choice.termId } })).data
  return toStudentView(choice.placed ? data : { ...data, class: null, results: null }, semester, choice.year)
}

export function useServerStudentView(enabled, semester, year) {
  const [state, setState] = useState({ key: null })
  const [attempt, setAttempt] = useState(0)
  const key = enabled ? [semester, year, attempt].join(':') : null

  useEffect(() => {
    if (key === null) return
    let active = true
    fetchStudentView(semester, year).then(
      view => active && setState({ key, status: 'ready', view }),
      error => active && setState({ key, status: 'error', error: apiMessage(error) }),
    )
    return () => { active = false }
  }, [key, semester, year])

  const reload = () => setAttempt(value => value + 1)
  return state.key === key ? { ...state, reload } : { status: 'loading', reload }
}
