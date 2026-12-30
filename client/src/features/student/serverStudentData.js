import { useEffect, useState } from 'react'
import { apiMessage, http } from '../../api/http.js'
import { feId } from '../admin/academics/serverAcademicData.js'

// Dữ liệu các màn Học sinh lấy từ GET /api/dashboard, chuyển sang đúng dạng `view` mà StudentWorkspace đang dùng.
const statuses = { passed: 'pass', failed: 'fail', missing: 'missing' }
const semesters = ['1', '2']

export function toStudentView(dto, semester) {
  const current = dto.terms.find(row => row.termId === dto.termId)
  const results = (dto.results?.subjects ?? []).map(row => ({
    id: feId('subject', row.id), name: row.name, shortScore: row.shortScore, periodScore: row.periodScore,
    average: row.average, status: statuses[row.status],
  }))
  const counts = dto.results?.counts ?? { passed: 0, failed: 0, missing: 0 }
  const group = dto.class
  return {
    term: semester ?? String(current?.number ?? '1'),
    student: { ...dto.student, id: feId('student', dto.student.id) },
    group: group && { id: feId('class', group.id), name: group.name, level: group.level, size: group.size,
      homeroom: group.homeroom ?? undefined },
    account: dto.account && { ...dto.account, role: 'STUDENT', locked: false },
    closed: Boolean(dto.results?.term?.closed),
    results,
    counts: { pass: counts.passed, fail: counts.failed, missing: counts.missing },
    teaching: (group?.teachers ?? []).map(row => ({ id: feId('subject', row.subjectId), subject: row.subject, teacher: row.teacher })),
    termProgress: semesters.map(term => {
      const row = dto.termProgress.find(item => String(item.number) === term)
      return { term, total: row?.total ?? 0, entered: Boolean(row?.entered), complete: row?.complete ?? 0 }
    }),
    semester: { average: dto.results?.semester.average ?? null, pass: dto.results?.semester.status === 'passed' },
  }
}

// semester là '1' | '2' theo học kỳ trong năm học đang xem; null thì lấy kỳ mới nhất đã xếp lớp.
export async function fetchStudentView(semester) {
  let { data } = await http.get('/dashboard')
  if (semester) {
    const year = data.terms.find(row => row.termId === data.termId)?.yearStart
    const wanted = data.terms.find(row => row.yearStart === year && String(row.number) === semester)
    if (!wanted) return toStudentView({ ...data, class: null, results: null }, semester)
    if (wanted.termId !== data.termId) data = (await http.get('/dashboard', { params: { termId: wanted.termId } })).data
  }
  return toStudentView(data, semester)
}

export function useServerStudentView(enabled, semester) {
  const [state, setState] = useState({ key: null })
  const [attempt, setAttempt] = useState(0)
  const key = enabled ? (semester ?? '') + ':' + attempt : null

  useEffect(() => {
    if (key === null) return
    let active = true
    fetchStudentView(semester).then(
      view => active && setState({ key, status: 'ready', view }),
      error => active && setState({ key, status: 'error', error: apiMessage(error) }),
    )
    return () => { active = false }
  }, [key, semester])

  const reload = () => setAttempt(value => value + 1)
  return state.key === key ? { ...state, reload } : { status: 'loading', reload }
}
